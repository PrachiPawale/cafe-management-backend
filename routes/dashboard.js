const express = require('express');
const pool = require('../supabaseConnection');
const router = express.Router();

var auth = require('../services/authentication');

router.get('/details', auth.authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                (SELECT COUNT(id) FROM public.category) AS "categoryCount",
                (SELECT COUNT(id) FROM public.product) AS "productCount",
                (SELECT COUNT(id) FROM public.bill) AS "billCount"
        `);

        const data = {
            category: Number(result.rows[0].categoryCount),
            product: Number(result.rows[0].productCount),
            bill: Number(result.rows[0].billCount)
        };

        return res.status(200).json(data);

    } catch (err) {
        console.error("DASHBOARD DATABASE ERROR:", err);

        return res.status(500).json({
            message: "Unable to retrieve dashboard details"
        });
    }
});

module.exports = router;