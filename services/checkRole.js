function checkRole(req, res, next) {

    const role = res.locals.role;

    if (!role) {
        return res.status(401).json({
            message: "User role not found"
        });
    }

    if (role.toLowerCase() !== 'admin') {
        return res.status(403).json({
            message: "Access Denied. Admin privileges required."
        });
    }

    next();
}

module.exports = {
    checkRole: checkRole
};