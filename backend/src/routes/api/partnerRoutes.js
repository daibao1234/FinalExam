const express = require('express');
const partnerController = require('../../controllers/partnerController');
const { authenticate } = require('../../middleware/auth');
const { authorize } = require('../../middleware/authorize');

const router = express.Router();

router.use(authenticate);

router.get('/', partnerController.listPartners);
router.post('/', authorize('ADMIN'), partnerController.createPartner);
router.put('/:id', authorize('ADMIN'), partnerController.updatePartner);
router.delete('/:id', authorize('ADMIN'), partnerController.deletePartner);

module.exports = router;
