// Validators: small functions that check and clean what the user typed
// Used by the auth controller (sign-up, login) and the admin setup script

// Cleans text: removes spaces at the start and end, and makes it lowercase
// (used for names and emails, never for passwords)
// If the value is not text, it returns an empty string
const sanitizeInput = (value) => {
    if (typeof value !== 'string') return '';
    return value.trim().toLowerCase();
};

// true if the email looks like name@domain.com
// Regex: some characters (no spaces or @), then @, then a domain, a dot, and an ending
const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return typeof email === 'string' && emailRegex.test(email);
};

// true if the password is strong
// Regex: at least one lowercase (?=.*[a-z]), one uppercase (?=.*[A-Z]),
// one number (?=.*\d), one special character (?=.*[\W_]), and 8 or more characters .{8,}
const isStrongPassword = (password) => {
    if (typeof password !== 'string') return false;

    const passRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;
    return passRegex.test(password);
};

// Checks that every required field is filled in
// Goes through the list of required names; if one is empty or not text, returns "<name> is required"
// Returns null when everything is filled in (null = no error)
const validateRequired = (fields, requiredKeys) => {
    for (const key of requiredKeys) {
        if (typeof fields[key] !== 'string' ||
            !fields[key].trim()) {
            return `${key} is required`;
        }
    }
    return null;
};

// Returns an error message if the email is missing or wrong, or null if it is fine
const validateEmail = (email) => {
    if (!email) return 'Email is required';
    if (!isValidEmail(email)) return 'Invalid email format';
    return null;
};

// Returns an error message if the password is missing or weak, or null if it is fine
const validatePassword = (password) => {
    if (!password) return 'Password is required';
    if (!isStrongPassword(password)) {
        return 'Password must have 8+ chars, upper, lower, number, and special char';
    }
    return null;
};

module.exports = {
    sanitizeInput,
    isValidEmail,
    isStrongPassword,
    validateRequired,
    validateEmail,
    validatePassword
};