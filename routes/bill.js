const express = require('express');
const pool = require('../supabaseConnection');
const router = express.Router();

let ejs = require('ejs');
let pdf = require('html-pdf');
let path = require('path');
var fs = require('fs');
var uuid = require('uuid');

var auth = require('../services/authentication');

const pdfDirectory = path.join(process.cwd(), 'generated_pdf');


// GENERATE BILL AND PDF REPORT
router.post('/generateReport', auth.authenticateToken, async (req, res) => {
    try {
        console.log("Incoming body:", req.body);

        const generatedUuid = uuid.v1();
        const orderDetails = req.body;

        if (!orderDetails.productDetails) {
            return res.status(400).json({
                error: "productDetails is missing from request body"
            });
        }

        let productDetailsReport;

        try {
            productDetailsReport =
                typeof orderDetails.productDetails === "string"
                    ? JSON.parse(orderDetails.productDetails)
                    : orderDetails.productDetails;

        } catch (parseErr) {
            return res.status(400).json({
                error: "Invalid productDetails JSON"
            });
        }

        // SAVE BILL IN SUPABASE
        await pool.query(
            `INSERT INTO public.bill
            (
                name,
                uuid,
                email,
                "contactNumber",
                "paymentMethod",
                total,
                "productDetails",
                "createdBy"
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [
                orderDetails.name,
                generatedUuid,
                orderDetails.email,
                orderDetails.contactNumber,
                orderDetails.paymentMethod,
                orderDetails.totalAmount,
                JSON.stringify(productDetailsReport),
                res.locals.email
            ]
        );

        // GENERATE PDF
        ejs.renderFile(
            path.join(__dirname, 'report.ejs'),
            {
                ProductDetails: productDetailsReport,
                name: orderDetails.name,
                email: orderDetails.email,
                contactNumber: orderDetails.contactNumber,
                paymentMethod: orderDetails.paymentMethod,
                totalAmount: orderDetails.totalAmount
            },
            async (err, html) => {

                if (err) {
                    console.error("EJS render error:", err);

                    return res.status(500).json({
                        message: "Bill saved, but PDF generation failed"
                    });
                }

                try {
                    await fs.promises.mkdir(pdfDirectory, {
                        recursive: true
                    });

                    pdf.create(html).toFile(
                        path.join(pdfDirectory, `${generatedUuid}.pdf`),
                        (err) => {

                            if (err) {
                                console.error("PDF creation error:", err);

                                return res.status(500).json({
                                    message: "Bill saved, but PDF generation failed"
                                });
                            }

                            return res.status(200).json({
                                uuid: generatedUuid
                            });
                        }
                    );

                } catch (err) {
                    console.error("PDF directory error:", err);

                    return res.status(500).json({
                        message: "Bill saved, but PDF generation failed"
                    });
                }
            }
        );

    } catch (err) {
        console.error("GENERATE BILL ERROR:", err);

        return res.status(500).json({
            message: "Unable to generate bill"
        });
    }
});


// GET PDF
router.post('/getPdf', auth.authenticateToken, async (req, res) => {
    try {
        const orderDetails = req.body;

        if (
            !orderDetails.uuid ||
            !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderDetails.uuid)
        ) {
            return res.status(400).json({
                message: "Invalid bill UUID"
            });
        }

        const pdfPath = path.join(
            pdfDirectory,
            `${orderDetails.uuid}.pdf`
        );

        // CHECK IF PDF ALREADY EXISTS
        if (fs.existsSync(pdfPath)) {
            res.contentType("application/pdf");
            return fs.createReadStream(pdfPath).pipe(res);
        }

        if (!orderDetails.productDetails) {
            return res.status(400).json({
                message: "Product details are required to generate PDF"
            });
        }

        let productDetailsReport;

        try {
            productDetailsReport =
                typeof orderDetails.productDetails === 'string'
                    ? JSON.parse(orderDetails.productDetails)
                    : orderDetails.productDetails;

        } catch (err) {
            return res.status(400).json({
                message: "Invalid product details"
            });
        }

        ejs.renderFile(
            path.join(__dirname, 'report.ejs'),
            {
                productDetails: productDetailsReport,
                name: orderDetails.name,
                email: orderDetails.email,
                contactNumber: orderDetails.contactNumber,
                paymentMethod: orderDetails.paymentMethod,
                totalAmount: orderDetails.totalAmount
            },
            async (err, html) => {

                if (err) {
                    console.error("PDF EJS error:", err);

                    return res.status(500).json({
                        message: "Unable to generate PDF"
                    });
                }

                try {
                    await fs.promises.mkdir(pdfDirectory, {
                        recursive: true
                    });

                    pdf.create(html).toFile(pdfPath, (err) => {

                        if (err) {
                            console.error("PDF creation error:", err);

                            return res.status(500).json({
                                message: "Unable to create PDF"
                            });
                        }

                        res.contentType("application/pdf");
                        fs.createReadStream(pdfPath).pipe(res);
                    });

                } catch (err) {
                    console.error("PDF directory error:", err);

                    return res.status(500).json({
                        message: "Unable to create PDF directory"
                    });
                }
            }
        );

    } catch (err) {
        console.error("GET PDF ERROR:", err);

        return res.status(500).json({
            message: "Unable to retrieve PDF"
        });
    }
});


// GET ALL BILLS
router.get('/getBills', auth.authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT *
             FROM public.bill
             ORDER BY id DESC`
        );

        // PostgreSQL automatically parses JSONB into JavaScript objects.
        return res.status(200).json(result.rows);

    } catch (err) {
        console.error("GET BILLS ERROR:", err);

        return res.status(500).json({
            message: "Unable to retrieve bills"
        });
    }
});


// DELETE BILL
router.delete('/delete/:id', auth.authenticateToken, async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid bill ID"
            });
        }

        const result = await pool.query(
            `DELETE FROM public.bill
             WHERE id = $1
             RETURNING id`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Bill id not found"
            });
        }

        return res.status(200).json({
            message: "Bill deleted successfully"
        });

    } catch (err) {
        console.error("DELETE BILL ERROR:", err);

        return res.status(500).json({
            message: "Unable to delete bill"
        });
    }
});


// GET INDIVIDUAL BILL
router.get('/bill/:id', auth.authenticateToken, async (req, res) => {
    try {
        const billId = Number(req.params.id);

        if (!Number.isInteger(billId) || billId <= 0) {
            return res.status(400).json({
                message: "Invalid bill ID"
            });
        }

        const result = await pool.query(
            `SELECT *
             FROM public.bill
             WHERE id = $1`,
            [billId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Bill not found"
            });
        }

        return res.status(200).json(result.rows[0]);

    } catch (err) {
        console.error("GET BILL ERROR:", err);

        return res.status(500).json({
            message: "Unable to retrieve bill"
        });
    }
});


module.exports = router;