const express = require('express');
const pool = require('../supabaseConnection');
const router = express.Router();

const auth = require('../services/authentication');
const checkRole = require('../services/checkRole');

// ADD CATEGORY
router.post('/add', auth.authenticateToken, checkRole.checkRole, async (req, res) => {
    try {
        const name = req.body.name?.trim();

        if (!name) {
            return res.status(400).json({
                message: "Category name is required"
            });
        }

        const result = await pool.query(
            `INSERT INTO public.category (name)
             VALUES ($1)
             RETURNING id`,
            [name]
        );

        return res.status(201).json({
            message: "Category Added Successfully",
            id: result.rows[0].id
        });

    } catch (err) {
        console.error("ADD CATEGORY ERROR:", err);

        return res.status(500).json({
            message: "Unable to add category"
        });
    }
});


// GET ALL CATEGORIES
router.get('/get', auth.authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT * FROM public.category ORDER BY name`
        );

        return res.status(200).json(result.rows);

    } catch (err) {
        console.error("GET CATEGORIES ERROR:", err);

        return res.status(500).json({
            message: "Unable to retrieve categories"
        });
    }
});


// UPDATE CATEGORY
router.patch('/update', auth.authenticateToken, checkRole.checkRole, async (req, res) => {
    try {
        const { id } = req.body;
        const name = req.body.name?.trim();

        if (!Number.isInteger(Number(id)) || Number(id) <= 0 || !name) {
            return res.status(400).json({
                message: "Valid category ID and name are required"
            });
        }

        const result = await pool.query(
            `UPDATE public.category
             SET name = $1
             WHERE id = $2
             RETURNING id`,
            [name, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Category not found"
            });
        }

        return res.status(200).json({
            message: "Category Updated Successfully"
        });

    } catch (err) {
        console.error("UPDATE CATEGORY ERROR:", err);

        return res.status(500).json({
            message: "Unable to update category"
        });
    }
});


// DELETE CATEGORY
router.delete('/:id', auth.authenticateToken, checkRole.checkRole, async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid category ID"
            });
        }

        const result = await pool.query(
            `DELETE FROM public.category
             WHERE id = $1
             RETURNING id`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Category not found"
            });
        }

        return res.status(200).json({
            message: "Category Deleted Successfully"
        });

    } catch (err) {
        console.error("DELETE CATEGORY ERROR:", err);

        return res.status(500).json({
            message: "Unable to delete category"
        });
    }
});

module.exports = router;