const express = require('express');
const controller = require('../controllers/linksController');

const router = express.Router();

router.post('/', controller.createLink);
router.get('/', controller.listLinks);
router.get('/:code/stats', controller.getStats);
router.delete('/:code', controller.deleteLink);

module.exports = router;
