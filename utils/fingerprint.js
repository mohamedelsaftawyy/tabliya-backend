const crypto = require('crypto');

// Makes a "fingerprint" of who sent the request, using data the browser sends:
// - user-agent: which browser (e.g. Chrome on Windows)  -> the browser
// - req.ip: the IP address of the device                -> the machine
// - origin: the website that sent the request          -> the origin
// The three are joined and hashed with SHA-256 (crypto is built into Node, no extra package)
// so the token holds a short code, not the real browser name or IP
const getFingerprint = (req) => {
    const browser = req.headers['user-agent'] || '';
    const machine = req.ip || '';
    const origin = req.headers.origin || '';

    return crypto
        .createHash('sha256')
        .update(browser + '|' + machine + '|' + origin)
        .digest('hex');
};

module.exports = getFingerprint;