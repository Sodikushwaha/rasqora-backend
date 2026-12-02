
const vendor = require('../models/vendor.js');
const Firm = require('../models/firm.js');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

dotenv.config();
const secretKey = process.env.JWT_SECRET;

const vendorRegister = async (req, res) => {
    const { username, email, password } = req.body;

    try {
        const vendorEmail = await vendor.findOne({ email });

        if (vendorEmail) {
            return res.status(400).json({
                message: 'Vendor already exists'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newVendor = new vendor({
            username,
            email,
            password: hashedPassword
        });

        await newVendor.save();

        console.log('Vendor registered successfully');

        res.status(201).json({
            message: 'Vendor registered successfully'
        });

    } catch (error) {
        console.error('Error registering vendor:', error);

        res.status(500).json({
            message: 'Internal server error',
            error: error.message
        });
    }
};


const vendorLogin = async (req, res) => {
    const { email, password } = req.body;

    try {
        const vendorData = await vendor.findOne({ email });

        if (!vendorData) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        const isPasswordCorrect = await bcrypt.compare(
            password,
            vendorData.password
        );

        if (!isPasswordCorrect) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        // Logged-in vendor ki actual ID
        const vendorId = vendorData._id;
        const firm = await Firm.findOne({ vendor: vendorId }).select('_id firmName');
        const linkedFirm = firm || vendorData.firm?.[0];

        const token = jwt.sign(
            { vendorId: vendorId },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );

        res.status(200).json({
            message: 'Vendor logged in successfully',
            token,
            vendorId,
            firmId: linkedFirm?._id || null,
            firmName: linkedFirm?.firmName || null
        });

        console.log('Logged-in Vendor ID:', vendorId);

    } catch (error) {
        console.error('Error logging in vendor:', error);

        res.status(500).json({
            message: 'Internal server error',
            error: error.message
        });
    }
};




const  getAllVendors = async (req, res) => {
    try {

        const vendors = await vendor.find().select('-password').populate('firm');
        res.status(200).json({ vendors });
    } catch (error) {
        console.error('Error fetching vendors:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: error.message
        });
    }
};

const getVendorById = async (req, res) => {
    const { vendorId } = req.params;
    try {
        const vendorData = await vendor.findById(vendorId).select('-password').populate('firm');

        if (!vendorData) {
            return res.status(404).json({
                message: 'Vendor not found'
            });
        }
        // const vendorFirmId = vendorData.firm[0]._id
        const vendorFirmId = vendorData.firm?.[0]?._id || null;

        res.status(200).json({ vendor: vendorData , vendorFirmId});
        // console.log(vendorData , vendorFirmId);
    } catch (error) {
        console.error('Error fetching vendor:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: error.message
        });
    }
};

const getMyProfile = async (req, res) => {
    try {
        const vendorData = await vendor.findById(req.vendorId).select('username email');

        if (!vendorData) {
            return res.status(404).json({ message: 'Vendor not found' });
        }

        return res.status(200).json({ vendor: vendorData });
    } catch (error) {
        console.error('Error fetching vendor profile:', error);
        return res.status(500).json({ message: 'Failed to fetch profile' });
    }
};

const updateMyProfile = async (req, res) => {
    const username = typeof req.body.username === 'string'
        ? req.body.username.trim()
        : '';
    const email = typeof req.body.email === 'string'
        ? req.body.email.trim().toLowerCase()
        : '';

    if (!username || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({
            message: 'Please provide a valid name and email address'
        });
    }

    try {
        const currentVendor = await vendor.findById(req.vendorId);

        if (!currentVendor) {
            return res.status(404).json({ message: 'Vendor not found' });
        }

        const existingVendor = await vendor.findOne({
            email,
            _id: { $ne: currentVendor._id }
        });

        if (existingVendor) {
            return res.status(409).json({ message: 'Email is already in use' });
        }

        currentVendor.username = username;
        currentVendor.email = email;
        await currentVendor.save();

        return res.status(200).json({
            message: 'Profile updated successfully',
            vendor: {
                _id: currentVendor._id,
                username: currentVendor.username,
                email: currentVendor.email
            }
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: 'Email is already in use' });
        }

        console.error('Error updating vendor profile:', error);
        return res.status(500).json({ message: 'Failed to update profile' });
    }
};

const changeMyPassword = async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    if (
        typeof currentPassword !== 'string' ||
        !currentPassword ||
        typeof newPassword !== 'string' ||
        newPassword.length < 8
    ) {
        return res.status(400).json({
            message: 'Enter your current password and a new password of at least 8 characters'
        });
    }

    try {
        const currentVendor = await vendor.findById(req.vendorId);

        if (!currentVendor) {
            return res.status(404).json({ message: 'Vendor not found' });
        }

        const passwordMatches = await bcrypt.compare(
            currentPassword,
            currentVendor.password
        );

        if (!passwordMatches) {
            return res.status(400).json({ message: 'Current password is incorrect' });
        }

        currentVendor.password = await bcrypt.hash(newPassword, 10);
        await currentVendor.save();

        return res.status(200).json({ message: 'Password changed successfully' });
    } catch (error) {
        console.error('Error changing vendor password:', error);
        return res.status(500).json({ message: 'Failed to change password' });
    }
};

module.exports = {
    vendorRegister,
    vendorLogin,
    getAllVendors,
    getVendorById,
    getMyProfile,
    updateMyProfile,
    changeMyPassword
};