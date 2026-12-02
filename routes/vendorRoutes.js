const vendorsController = require('../controllers/vendorController');
const verifyToken = require('../middlewares/verifyToken');
const express = require('express');
const router = express.Router();

router.post('/register', vendorsController.vendorRegister);
router.post('/login', vendorsController.vendorLogin);
// router.get('/vendors', vendorsController.getAllVendors);
router.get('/all-vendors', vendorsController.getAllVendors);
router.get('/profile', verifyToken, vendorsController.getMyProfile);
router.put('/profile', verifyToken, vendorsController.updateMyProfile);
router.put('/profile/password', verifyToken, vendorsController.changeMyPassword);
// router.get('/vendors/:vendorId', vendorsController.getVendorById);
router.get('/:vendorId', vendorsController.getVendorById);
module.exports = router;
