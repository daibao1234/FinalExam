const handoverService = require('../services/handoverService');
const { asyncHandler } = require('../utils/errors');
const { sendSuccess } = require('../utils/dto');

const listByContract = asyncHandler(async (req, res) => {
  const items = await handoverService.listHandoversByContract(req.user, req.params.id);
  return sendSuccess(res, items);
});

const createForContract = asyncHandler(async (req, res) => {
  const handover = await handoverService.createHandover(req.user, req.params.id, req.body);
  return sendSuccess(res, handover, 201);
});

const updateHandover = asyncHandler(async (req, res) => {
  const handover = await handoverService.updateHandover(req.user, req.params.id, req.body);
  return sendSuccess(res, handover);
});

module.exports = {
  listByContract,
  createForContract,
  updateHandover,
};
