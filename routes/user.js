const express = require('express');
const pool = require('../supabaseConnection');
const router = express.Router();

const jwt = require('jsonwebtoken');
require('dotenv').config();

var auth = require('../services/authentication');
var checkRole = require('../services/checkRole');

// SIGNUP
router.post('/signup', async (req, res) => {
    try {
        const user = req.body;

        const existingUser = await pool.query(
            'SELECT email FROM public."user" WHERE email = $1',
            [user.email]
        );

        if (existingUser.rows.length > 0) {
            return res.status(400).json({
                message: "Email Already Exist."
            });
        }

        await pool.query(
            `INSERT INTO public."user"
            (name, "contactNumber", email, password, status, role)
            VALUES ($1, $2, $3, $4, 'true', 'user')`,
            [
                user.name,
                user.contactNumber,
                user.email,
                user.password
            ]
        );

        return res.status(200).json({
            message: "Successfully Registered"
        });

    } catch (err) {
        console.error("SIGNUP DATABASE ERROR:", err);

        if (err.code === '23505') {
            return res.status(400).json({
                message: "Email Already Exist."
            });
        }

        return res.status(500).json({
            message: "Database error during signup"
        });
    }
});


// LOGIN
router.post('/login', async (req, res) => {
    try {
        const user = req.body;

        const result = await pool.query(
            `SELECT email, password, role, status
             FROM public."user"
             WHERE email = $1`,
            [user.email]
        );

        if (
            result.rows.length === 0 ||
            result.rows[0].password != user.password
        ) {
            return res.status(401).json({
                message: "Incorrect Username or password"
            });
        }

        if (result.rows[0].status === 'false') {
            return res.status(401).json({
                message: "Wait for Admin Approval"
            });
        }

        if (!process.env.ACCESS_TOKEN) {
            console.error("ACCESS_TOKEN is missing.");

            return res.status(500).json({
                message: "Server authentication configuration error"
            });
        }

        const response = {
            email: result.rows[0].email,
            role: result.rows[0].role
        };

        const accessToken = jwt.sign(
            response,
            process.env.ACCESS_TOKEN,
            { expiresIn: '8h' }
        );

        return res.status(200).json({
            token: accessToken
        });

    } catch (err) {
        console.error("LOGIN DATABASE ERROR:", err);

        return res.status(500).json({
            message: "Database error during login"
        });
    }
});


// FORGOT PASSWORD
router.post('/forgotPassword', async (req, res) => {
    try {
        const user = req.body;

        const result = await pool.query(
            `SELECT email FROM public."user" WHERE email = $1`,
            [user.email]
        );

        if (result.rows.length === 0) {
            return res.status(200).json({
                message: "If the email is registered, password reset instructions will be sent."
            });
        }

        return res.status(200).json({
            message: "Password reset functionality needs to be configured."
        });

    } catch (err) {
        console.error("FORGOT PASSWORD DATABASE ERROR:", err);

        return res.status(500).json({
            message: "Unable to process your request."
        });
    }
});


// GET USERS
router.get(
    '/get',
    auth.authenticateToken,
    checkRole.checkRole,
    async (req, res) => {
        try {
            const result = await pool.query(
                `SELECT id, name, email, "contactNumber", status
                 FROM public."user"
                 WHERE role = 'user'`
            );

            return res.status(200).json(result.rows);

        } catch (err) {
            console.error("GET USERS DATABASE ERROR:", err);

            return res.status(500).json({
                message: "Unable to retrieve users"
            });
        }
    }
);


// UPDATE USER STATUS
router.patch(
    '/update',
    auth.authenticateToken,
    checkRole.checkRole,
    async (req, res) => {
        try {
            const user = req.body;

            const result = await pool.query(
                `UPDATE public."user"
                 SET status = $1
                 WHERE id = $2
                 RETURNING id`,
                [user.status, user.id]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    message: "User id does not exist"
                });
            }

            return res.status(200).json({
                message: "User Updated Successfully"
            });

        } catch (err) {
            console.error("UPDATE USER DATABASE ERROR:", err);

            return res.status(500).json({
                message: "Unable to update user"
            });
        }
    }
);


// CHECK TOKEN
router.get('/checkToken', auth.authenticateToken, (req, res) => {
    return res.status(200).json({
        message: "True"
    });
});


// CHANGE PASSWORD
router.post('/changePassword', auth.authenticateToken, async (req, res) => {
    try {
        const oldPassword = req.body.oldPassword;
        const newPassword = req.body.newPassword;
        const email = res.locals.email;

        const result = await pool.query(
            `SELECT password
             FROM public."user"
             WHERE email = $1`,
            [email]
        );

        if (
            result.rows.length === 0 ||
            result.rows[0].password != oldPassword
        ) {
            return res.status(400).json({
                message: "Incorrect Old Password"
            });
        }

        await pool.query(
            `UPDATE public."user"
             SET password = $1
             WHERE email = $2`,
            [newPassword, email]
        );

        return res.status(200).json({
            message: "Password Updated Successfully."
        });

    } catch (err) {
        console.error("CHANGE PASSWORD DATABASE ERROR:", err);

        return res.status(500).json({
            message: "Unable to update password"
        });
    }
});


module.exports = router;