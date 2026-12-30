const contractService = require('../services/contractService');
const { asyncHandler } = require('../utils/errors');
const { sendNoContent, sendSuccess } = require('../utils/dto');

const listContracts = asyncHandler(async (req, res) => {
  const result = await contractService.listContracts(req.user, req.query);
  return sendSuccess(res, result);
});

const getContractById = asyncHandler(async (req, res) => {
  const contract = await contractService.getContractById(req.user, req.params.id);
  return sendSuccess(res, contract);
});

const createContract = asyncHandler(async (req, res) => {
  const contract = await contractService.createContract(req.user, req.body);
  return sendSuccess(res, contract, 201);
});

const updateContract = asyncHandler(async (req, res) => {
  const contract = await contractService.updateContract(req.user, req.params.id, req.body);
  return sendSuccess(res, contract);
});

const deleteContract = asyncHandler(async (req, res) => {
  await contractService.deleteContract(req.user, req.params.id);
  return sendNoContent(res);
});

const submitContract = asyncHandler(async (req, res) => {
  const contract = await contractService.submitContract(req.user, req.params.id);
  return sendSuccess(res, contract);
});

const approveContract = asyncHandler(async (req, res) => {
  const contract = await contractService.approveContract(req.params.id);
  return sendSuccess(res, contract);
});

const rejectContract = asyncHandler(async (req, res) => {
  const contract = await contractService.rejectContract(req.params.id, req.body);
  return sendSuccess(res, contract);
});

module.exports = {
  listContracts,
  getContractById,
  createContract,
  updateContract,
  deleteContract,
  submitContract,
  approveContract,
  rejectContract,
};
