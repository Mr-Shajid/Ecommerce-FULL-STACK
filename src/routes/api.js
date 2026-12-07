const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const authVerificationAdmin = require('../middlewares/authVerificationAdmin');

//.......super admin routes .........
router.post('/admin-register', adminController.register);
router.post('/admin-login', adminController.login);
router.get('/admin',authVerificationAdmin, adminController.admin);
router.get('/admin-verify',authVerificationAdmin, adminController.adminVerify);
router.get('/admin-logout',authVerificationAdmin, adminController.adminLogout);
router.put('/admin-update',authVerificationAdmin, adminController.adminUpdate);

module.exports = router;