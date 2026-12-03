// Validation of Lithuanian IBAN numbers (the account number format used in bank transfers).
// A Lithuanian IBAN has 20 characters: "LT" + 2 check digits + 16 digits of the account.
// Example: LT12 1000 0111 0100 1000

export const COUNTRY_CODE = 'LT';
export const IBAN_LENGTH = 20;

// All error messages live in one place, so tests do not depend on "magic strings".
export const ERRORS = {
  NOT_A_STRING: 'IBAN must be a string',
  EMPTY: 'IBAN must not be empty',
  WRONG_LENGTH: `IBAN must be exactly ${IBAN_LENGTH} characters long`,
  WRONG_COUNTRY: `IBAN must start with "${COUNTRY_CODE}"`,
  INVALID_CHARACTERS: 'After the country code only digits are allowed',
  INVALID_CHECKSUM: 'IBAN checksum is not correct',
};

/**
 * Calculates the remainder of division by 97 for an IBAN written in "rearranged" form.
 * Letters are replaced with numbers (A = 10, B = 11, ... Z = 35).
 * The number is too big for JavaScript, so the remainder is calculated digit by digit.
 */
function mod97(text) {
  let remainder = 0;
  for (const char of text) {
    const value = char >= 'A' && char <= 'Z' ? String(char.charCodeAt(0) - 55) : char;
    for (const digit of value) {
      remainder = (remainder * 10 + Number(digit)) % 97;
    }
  }
  return remainder;
}

/**
 * Checks a Lithuanian IBAN.
 *
 * @param {*} iban - value entered by the user (should be a string)
 * @returns {{ isValid: boolean, errors: string[] }}
 *          isValid is true only when the errors array is empty.
 *          The function never throws: wrong input types are reported as errors.
 */
export function validateLtIban(iban) {
  // Rule 1: the value must be a string. Other checks make no sense for other types.
  if (typeof iban !== 'string') {
    return { isValid: false, errors: [ERRORS.NOT_A_STRING] };
  }

  // Rule 2: all whitespace (spaces, tabs, new lines, non-breaking spaces) is ignored
  // and letters are case-insensitive, because people copy IBANs in different formats.
  const normalized = iban.replace(/\s/g, '').toUpperCase();

  // Rule 3: an empty value (or only whitespace) gets its own clear message.
  if (normalized.length === 0) {
    return { isValid: false, errors: [ERRORS.EMPTY] };
  }

  const errors = [];

  // Rule 4: the length must be exactly 20 characters.
  if (normalized.length !== IBAN_LENGTH) errors.push(ERRORS.WRONG_LENGTH);

  // Rule 5: the first two characters must be the country code.
  if (normalized.slice(0, 2) !== COUNTRY_CODE) errors.push(ERRORS.WRONG_COUNTRY);

  // Rule 6: everything after the country code must be digits.
  if (!/^\d*$/.test(normalized.slice(2))) errors.push(ERRORS.INVALID_CHARACTERS);

  // Rule 7: the checksum is checked only if the format is already correct.
  // Move the first 4 characters to the end, the remainder of division by 97 must be 1.
  if (errors.length === 0) {
    const rearranged = normalized.slice(4) + normalized.slice(0, 4);
    if (mod97(rearranged) !== 1) errors.push(ERRORS.INVALID_CHECKSUM);
  }

  return { isValid: errors.length === 0, errors };
}
