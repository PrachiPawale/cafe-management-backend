const express = require('express');
const connection = require('../connection');
const router = express.Router();

const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
require('dotenv').config();
var auth = require('../services/authentication');
var checkRole = require('../services/checkRole');

router.post('/signup', (req, res) => {
    let user = req.body;
    query = "select email,password,role,status from user where email=?"
    connection.query(query, [user.email], (err, results) => {
        if (!err) {
            if (results.length <= 0) {
                query = "insert into user(name,contactNumber,email,password,status,role) values(?,?,?,?,'true','user')";
                connection.query(query, [user.name, user.contactNumber, user.email, user.password], (err, results) => {
                    if (!err) {
                        return res.status(200).json({ message: "Successfully Registered" });
                    }
                    else {
                        return res.status(500).json(err);
                    }
                })
            }
            else {
                return res.status(400).json({ message: "Email Already Exist." });
            }
        }
        else {
            return res.status(500).json(err);
        }
    })

})

router.post('/login', (req, res) => {
    const user = req.body;

    const query = "SELECT email, password, role, status FROM user WHERE email = ?";

    connection.query(query, [user.email], (err, results) => {

        // Log the actual database error in Render
        if (err) {
            console.error("LOGIN DATABASE ERROR:", err);
            return res.status(500).json({
                message: "Database error during login"
            });
        }

        if (!results || results.length === 0 ||
            results[0].password != user.password) {

            return res.status(401).json({
                message: "Incorrect Username or password"
            });
        }

        if (results[0].status === 'false') {
            return res.status(401).json({
                message: "Wait for Admin Approval"
            });
        }

        if (!process.env.ACCESS_TOKEN) {
            console.error("ACCESS_TOKEN is missing in environment variables.");

            return res.status(500).json({
                message: "Server authentication configuration error"
            });
        }

        const response = {
            email: results[0].email,
            role: results[0].role
        };

        const accessToken = jwt.sign(
            response,
            process.env.ACCESS_TOKEN,
            { expiresIn: '8h' }
        );

        return res.status(200).json({
            token: accessToken
        });
    });
});

var transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL,
        pass: process.env.PASSWORD
    }
})

router.post('/forgotPassword', (req, res) => {
    const user = req.body;

    const query = "SELECT email FROM user WHERE email = ?";

    connection.query(query, [user.email], (err, results) => {

        if (err) {
            console.error("Forgot password database error:", err);
            return res.status(500).json({
                message: "Unable to process your request."
            });
        }

        // Use the same response whether the email exists or not.
        if (results.length === 0) {
            return res.status(200).json({
                message: "If the email is registered, password reset instructions will be sent."
            });
        }

        // Password reset token functionality should be implemented here.
        return res.status(200).json({
            message: "Password reset functionality needs to be configured."
        });
    });
});

router.get('/get', auth.authenticateToken, checkRole.checkRole, (req, res) => {
    var query = "select id,name,email,contactNumber,status from user where role='user'";
    connection.query(query, (err, results) => {
        if (!err) {
            return res.status(200).json(results);
        }
        else {
            return res.status(500).json(err);
        }
    })
})

router.patch('/update', auth.authenticateToken, checkRole.checkRole, (req, res) => {
    let user = req.body;
    var query = "update user set status=? where id=?";
    connection.query(query, [user.status, user.id], (err, results) => {
        if (!err) {
            if (results.affectedRows == 0) {
                return res.status(404).json({ message: "User id does not exist" });
            }
            return res.status(200).json({ message: "User Updated Successfully" });
        }
        else {
            return res.status(500).json(err);
        }
    })
})

router.get('/checkToken', auth.authenticateToken, (req, res) => {
    return res.status(200).json({ message: "True" });
})

router.post('/changePassword', auth.authenticateToken, (req, res) => {
    const user = {
        OldPassword: req.body.oldPassword,
        newPassword: req.body.newPassword
    };
    const email = res.locals.email;
    var query = "select *from user where email=? and password=?";
    connection.query(query, [email, user.OldPassword], (err, results) => {
        if (!err) {
            if (results.length <= 0) {
                return res.status(400).json({ message: "Incorrect Old Password" });
            }
            else if (results[0].password == user.OldPassword) {
                query = "update user set password=? where email=?";
                connection.query(query, [user.newPassword, email], (err, results) => {
                    if (!err) {
                        return res.status(200).json({ message: "Password Updated Successfully." })
                    }
                    else {
                        return res.status(500).json(err);
                    }
                })
            }
            else {
                return res.status(400).json({ message: "Something Went Wrong. Please Try Again Later." });
            }
        }
        else {
            return res.status(500).json(err);
        }
    })
})

module.exports = router;