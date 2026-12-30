const express = require('express');
const handoverController = require('../../controllers/handoverController');
const { authenticate } = require('../../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.patch('/:id', handoverController.updateHandover);

module.exports = router;
