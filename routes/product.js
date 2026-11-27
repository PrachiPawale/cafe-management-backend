const express = require('express');
const pool = require('../supabaseConnection');
const router = express.Router();

var auth = require('../services/authentication');
var checkRole = require('../services/checkRole');

// ADD PRODUCT
router.post(
    '/add',
    auth.authenticateToken,
    checkRole.checkRole,
    async (req, res) => {
        try {
            const product = req.body;

            console.log("Product received:", product);

            await pool.query(
                `INSERT INTO public.product
                (name, "categoryId", description, price, status)
                VALUES ($1, $2, $3, $4, 'true')`,
                [
                    product.name,
                    product.categoryId,
                    product.description,
                    product.price
                ]
            );

            return res.status(200).json({
                message: "Product Added Successfully."
            });

        } catch (err) {
            console.error("PRODUCT ADD ERROR:", err);

            return res.status(500).json({
                message: "Unable to add product"
            });
        }
    }
);


// GET ALL PRODUCTS
router.get('/get', auth.authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                p.id,
                p.name,
                p.description,
                p.price,
                p.status,
                c.id AS "categoryId",
                c.name AS "categoryName"
             FROM public.product AS p
             INNER JOIN public.category AS c
             ON p."categoryId" = c.id`
        );

        return res.status(200).json(result.rows);

    } catch (err) {
        console.error("GET PRODUCTS ERROR:", err);

        return res.status(500).json({
            message: "Unable to retrieve products"
        });
    }
});


// GET PRODUCTS BY CATEGORY
router.get('/getByCategory/:id', auth.authenticateToken, async (req, res) => {
    try {
        const id = req.params.id;

        const result = await pool.query(
            `SELECT id, name
             FROM public.product
             WHERE "categoryId" = $1 AND status = 'true'`,
            [id]
        );

        return res.status(200).json(result.rows);

    } catch (err) {
        console.error("GET PRODUCTS BY CATEGORY ERROR:", err);

        return res.status(500).json({
            message: "Unable to retrieve products"
        });
    }
});


// GET PRODUCT BY ID
router.get('/getById/:id', auth.authenticateToken, async (req, res) => {
    try {
        const id = req.params.id;

        const result = await pool.query(
            `SELECT id, name, description, price
             FROM public.product
             WHERE id = $1`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Product ID not found."
            });
        }

        return res.status(200).json(result.rows[0]);

    } catch (err) {
        console.error("GET PRODUCT BY ID ERROR:", err);

        return res.status(500).json({
            message: "Unable to retrieve product"
        });
    }
});


// UPDATE PRODUCT
router.post(
    '/update',
    auth.authenticateToken,
    checkRole.checkRole,
    async (req, res) => {
        try {
            const product = req.body;

            const result = await pool.query(
                `UPDATE public.product
                 SET name = $1,
                     "categoryId" = $2,
                     description = $3,
                     price = $4
                 WHERE id = $5
                 RETURNING id`,
                [
                    product.name,
                    product.categoryId,
                    product.description,
                    product.price,
                    product.id
                ]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    message: "Product ID not found."
                });
            }

            return res.status(200).json({
                message: "Product updated successfully."
            });

        } catch (err) {
            console.error("PRODUCT UPDATE ERROR:", err);

            return res.status(500).json({
                message: "Unable to update product"
            });
        }
    }
);


// DELETE PRODUCT
router.delete(
    '/delete/:id',
    auth.authenticateToken,
    checkRole.checkRole,
    async (req, res) => {
        try {
            const id = req.params.id;

            const result = await pool.query(
                `DELETE FROM public.product
                 WHERE id = $1
                 RETURNING id`,
                [id]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    message: "Product id does not found."
                });
            }

            return res.status(200).json({
                message: "Product Deleted Successfully."
            });

        } catch (err) {
            console.error("PRODUCT DELETE ERROR:", err);

            return res.status(500).json({
                message: "Unable to delete product"
            });
        }
    }
);


// UPDATE PRODUCT STATUS
router.patch(
    '/updateStatus',
    auth.authenticateToken,
    checkRole.checkRole,
    async (req, res) => {
        try {
            const product = req.body;

            const result = await pool.query(
                `UPDATE public.product
                 SET status = $1
                 WHERE id = $2
                 RETURNING id`,
                [product.status, product.id]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    message: "Product id does not found."
                });
            }

            return res.status(200).json({
                message: "Product Status Updated Successfully."
            });

        } catch (err) {
            console.error("PRODUCT STATUS UPDATE ERROR:", err);

            return res.status(500).json({
                message: "Unable to update product status"
            });
        }
    }
);


module.exports = router;