const { executeJavaScript } = require('../services/executionService');
const logger = require('../utils/logger');

async function executeCode(req, res) {
  const { code, language } = req.body;
  const ip = req.ip;

  logger.info(`Code execution request: lang=${language} ip=${ip} codeLen=${code.length}`);

  try {
    let result;
    switch (language.toLowerCase()) {
      case 'javascript':
        result = await executeJavaScript(code);
        break;
      default:
        return res.status(400).json({ error: 'Unsupported language' });
    }

    res.json(result);
  } catch (err) {
    logger.error(`Execution controller error: ${err.message}`);
    res.status(500).json({ error: 'Execution service failed', output: '', executionTime: 0 });
  }
}

module.exports = { executeCode };
