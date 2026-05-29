/**
 * adminOnly — must come after protect middleware.
 * Blocks access if the user is not an admin.
 */
exports.adminOnly = (req, res, next) => {
  if (!req.user?.isAdmin) {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin only.',
    });
  }
  next();
};
