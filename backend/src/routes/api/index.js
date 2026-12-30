const express = require('express');
const authRoutes = require('./authRoutes');
const userRoutes = require('./userRoutes');
const partnerRoutes = require('./partnerRoutes');
const contractRoutes = require('./contractRoutes');
const requestRoutes = require('./requestRoutes');
const handoverRoutes = require('./handoverRoutes');
const dashboardRoutes = require('./dashboardRoutes');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/partners', partnerRoutes);
router.use('/contracts', contractRoutes);
router.use('/requests', requestRoutes);
router.use('/handovers', handoverRoutes);
router.use('/dashboard', dashboardRoutes);

module.exports = router;
