const express = require('express');
const connection = require('../connection');
const router = express.Router();

const auth = require('../services/authentication');
const checkRole = require('../services/checkRole');

// ADD CATEGORY
router.post('/add', auth.authenticateToken, checkRole.checkRole, (req, res) => {

    const name = req.body.name?.trim();

    if (!name) {
        return res.status(400).json({
            message: "Category name is required"
        });
    }

    const query = "INSERT INTO category (name) VALUES (?)";

    connection.query(query, [name], (err, results) => {

        if (err) {
            console.error(err);
            return res.status(500).json({
                message: "Unable to add category"
            });
        }

        return res.status(201).json({
            message: "Category Added Successfully",
            id: results.insertId
        });
    });
});


// GET ALL CATEGORIES
router.get('/get', auth.authenticateToken, (req, res) => {

    const query = "SELECT * FROM category ORDER BY name";

    connection.query(query, (err, results) => {

        if (err) {
            console.error(err);
            return res.status(500).json({
                message: "Unable to retrieve categories"
            });
        }

        return res.status(200).json(results);
    });
});


// UPDATE CATEGORY
router.patch('/update', auth.authenticateToken, checkRole.checkRole, (req, res) => {

    const { id } = req.body;
    const name = req.body.name?.trim();

    if (!Number.isInteger(Number(id)) || Number(id) <= 0 || !name) {
        return res.status(400).json({
            message: "Valid category ID and name are required"
        });
    }

    const query = "UPDATE category SET name = ? WHERE id = ?";

    connection.query(query, [name, id], (err, results) => {

        if (err) {
            console.error(err);
            return res.status(500).json({
                message: "Unable to update category"
            });
        }

        if (results.affectedRows === 0) {

            // Check whether the category exists.
            connection.query(
                "SELECT id FROM category WHERE id = ?",
                [id],
                (checkErr, rows) => {

                    if (checkErr) {
                        console.error(checkErr);
                        return res.status(500).json({
                            message: "Unable to verify category"
                        });
                    }

                    if (rows.length === 0) {
                        return res.status(404).json({
                            message: "Category not found"
                        });
                    }

                    return res.status(200).json({
                        message: "Category Updated Successfully"
                    });
                }
            );

            return;
        }

        return res.status(200).json({
            message: "Category Updated Successfully"
        });
    });
});


// DELETE CATEGORY
router.delete('/:id', auth.authenticateToken, checkRole.checkRole, (req, res) => {

    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid category ID"
        });
    }

    const query = "DELETE FROM category WHERE id = ?";

    connection.query(query, [id], (err, results) => {

        if (err) {
            console.error(err);
            return res.status(500).json({
                message: "Unable to delete category"
            });
        }

        if (results.affectedRows === 0) {
            return res.status(404).json({
                message: "Category not found"
            });
        }

        return res.status(200).json({
            message: "Category Deleted Successfully"
        });
    });
});

module.exports = router;    