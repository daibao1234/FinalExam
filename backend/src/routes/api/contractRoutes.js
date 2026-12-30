const express = require('express');
const contractController = require('../../controllers/contractController');
const handoverController = require('../../controllers/handoverController');
const { authenticate } = require('../../middleware/auth');
const { authorize } = require('../../middleware/authorize');

const router = express.Router();

router.use(authenticate);

router.get('/', contractController.listContracts);
router.get('/:id', contractController.getContractById);
router.post('/', authorize('ADMIN', 'STAFF'), contractController.createContract);
router.put('/:id', authorize('ADMIN', 'STAFF'), contractController.updateContract);
router.delete('/:id', authorize('ADMIN', 'STAFF'), contractController.deleteContract);

router.post('/:id/submit', authorize('STAFF'), contractController.submitContract);
router.post('/:id/approve', authorize('ADMIN'), contractController.approveContract);
router.post('/:id/reject', authorize('ADMIN'), contractController.rejectContract);

router.get('/:id/handovers', handoverController.listByContract);
router.post('/:id/handovers', authorize('ADMIN', 'STAFF'), handoverController.createForContract);

module.exports = router;
