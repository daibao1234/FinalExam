const requestService = require('../services/requestService');
const { asyncHandler } = require('../utils/errors');
const { sendNoContent, sendSuccess } = require('../utils/dto');

const listRequests = asyncHandler(async (req, res) => {
  const result = await requestService.listRequests(req.user, req.query);
  return sendSuccess(res, result);
});

const getRequestById = asyncHandler(async (req, res) => {
  const request = await requestService.getRequestById(req.user, req.params.id);
  return sendSuccess(res, request);
});

const createRequest = asyncHandler(async (req, res) => {
  const request = await requestService.createRequest(req.user, req.body);
  return sendSuccess(res, request, 201);
});

const updateRequest = asyncHandler(async (req, res) => {
  const request = await requestService.updateRequest(req.user, req.params.id, req.body);
  return sendSuccess(res, request);
});

const deleteRequest = asyncHandler(async (req, res) => {
  await requestService.deleteRequest(req.user, req.params.id);
  return sendNoContent(res);
});

const reviewRequest = asyncHandler(async (req, res) => {
  const request = await requestService.reviewRequest(req.user, req.params.id, req.body);
  return sendSuccess(res, request);
});

module.exports = {
  listRequests,
  getRequestById,
  createRequest,
  updateRequest,
  deleteRequest,
  reviewRequest,
};
