const express = require('express');
const requestController = require('../../controllers/requestController');
const { authenticate } = require('../../middleware/auth');
const { authorize } = require('../../middleware/authorize');

const router = express.Router();

router.use(authenticate);

router.get('/', requestController.listRequests);
router.get('/:id', requestController.getRequestById);
router.post('/', authorize('STAFF', 'CUSTOMER'), requestController.createRequest);
router.put('/:id', authorize('STAFF', 'CUSTOMER'), requestController.updateRequest);
router.delete('/:id', authorize('STAFF', 'CUSTOMER'), requestController.deleteRequest);
router.post('/:id/review', authorize('ADMIN'), requestController.reviewRequest);

module.exports = router;
