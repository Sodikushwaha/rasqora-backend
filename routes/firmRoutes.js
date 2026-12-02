const express = require('express');
const firmController = require('../controllers/firmController');
const verifyToken = require('../middlewares/verifyToken');
 const router = express.Router();


 router.post('/add-firm', verifyToken, firmController.addFirm);
 router.get('/get-firms', firmController.getAllFirms);
 router.get('/my-firm', verifyToken, firmController.getMyFirm);
 router.put('/my-firm', verifyToken, firmController.updateMyFirm);
 router.get('/get-firms/:vendorId', firmController.getFirmsByVendor);
 router.put('/update-image/:firmId', verifyToken, firmController.updateFirmImage);
 router.delete('/delete-firm/:firmId', verifyToken, firmController.deleteFirmById);

 module.exports = router;