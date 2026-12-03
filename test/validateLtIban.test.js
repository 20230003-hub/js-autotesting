import { expect } from 'chai';
import { validateLtIban, ERRORS, IBAN_LENGTH, COUNTRY_CODE } from '../src/validateLtIban.js';

// -----------------------------------------------------------------------------
// Test data
// -----------------------------------------------------------------------------
// Only the public example from the IBAN registry and synthetic numbers are used.
// There are NO real bank accounts here. The check digits of every valid number were
// calculated separately from the code under test (with BigInt), so the tests do not
// repeat the algorithm of the function.
const REGISTRY_EXAMPLE = 'LT121000011101001000';

const VALID_IBANS = [
  ['registry example', REGISTRY_EXAMPLE],
  ['account of all zeros', 'LT160000000000000000'],
  ['account of all nines', 'LT189999999999999999'],
  ['account with ascending digits', 'LT091234567890123456'],
  ['account of repeated fives', 'LT715555555555555555'],
];

describe('validateLtIban', () => {
  // ---------------------------------------------------------------------------
  // Lifecycle hooks
  // An IBAN is sensitive financial data, so the validator must never print it.
  // We replace console methods with counters and check that nobody called them.
  // ---------------------------------------------------------------------------
  const consoleMethods = ['log', 'warn', 'error'];
  const originalConsole = {};
  let consoleCalls = 0; // how many times console was used during the current test
  let result; // result of the current test

  before(() => {
    // Runs ONCE before all tests: install the "spies" instead of console methods.
    consoleMethods.forEach((name) => {
      originalConsole[name] = console[name];
      console[name] = () => {
        consoleCalls += 1;
      };
    });
  });

  beforeEach(() => {
    // Runs before EVERY test: start with a clean state, tests must not affect each other.
    consoleCalls = 0;
    result = undefined;
  });

  afterEach(() => {
    // Runs after EVERY test: the validator must not have printed anything.
    expect(consoleCalls, 'validateLtIban must not print data to the console').to.equal(0);
  });

  after(() => {
    // Runs ONCE after all tests: put the real console methods back.
    consoleMethods.forEach((name) => {
      console[name] = originalConsole[name];
    });
  });

  // ---------------------------------------------------------------------------
  // 1. SMOKE tests: "does it work at all?" Fast and shallow.
  // ---------------------------------------------------------------------------
  describe('Smoke tests', () => {
    it('is a function', () => {
      expect(validateLtIban).to.be.a('function');
    });

    it('returns an object with isValid (boolean) and errors (array)', () => {
      result = validateLtIban(REGISTRY_EXAMPLE);
      expect(result).to.be.an('object');
      expect(result).to.have.property('isValid').that.is.a('boolean');
      expect(result).to.have.property('errors').that.is.an('array');
    });

    it('accepts one valid IBAN', () => {
      expect(validateLtIban(REGISTRY_EXAMPLE).isValid).to.equal(true);
    });

    it('rejects one invalid IBAN', () => {
      expect(validateLtIban('LT00').isValid).to.equal(false);
    });
  });

  // ---------------------------------------------------------------------------
  // 2. DOMAIN tests: the real business rules, one by one.
  // ---------------------------------------------------------------------------
  describe('Domain tests: positive (valid IBANs)', () => {
    VALID_IBANS.forEach(([description, iban]) => {
      it(`accepts ${description}: ${iban}`, () => {
        result = validateLtIban(iban);
        expect(result).to.deep.equal({ isValid: true, errors: [] });
      });
    });

    it('accepts the registry example written in the usual groups of four', () => {
      expect(validateLtIban('LT12 1000 0111 0100 1000').isValid).to.equal(true);
    });
  });

  describe('Domain tests: negative (invalid IBANs)', () => {
    // [description, input, exact list of expected errors]
    const invalidIbans = [
      ['wrong check digits (13 instead of 12)', 'LT131000011101001000', [ERRORS.INVALID_CHECKSUM]],
      ['check digits 00', 'LT001000011101001000', [ERRORS.INVALID_CHECKSUM]],
      ['check digits 99', 'LT991000011101001000', [ERRORS.INVALID_CHECKSUM]],
      ['Estonian IBAN (20 characters, but another country)', 'EE382200221020145685', [ERRORS.WRONG_COUNTRY]],
      ['German IBAN (22 characters, another country)', 'DE89 3704 0044 0532 0130 00', [ERRORS.WRONG_LENGTH, ERRORS.WRONG_COUNTRY]],
      ['country code in the wrong order (TL)', 'TL121000011101001000', [ERRORS.WRONG_COUNTRY]],
      ['no country code, only digits', '12100001110100100000', [ERRORS.WRONG_COUNTRY]],
      ['Latin letter A in the account part', 'LT12100001110100100A', [ERRORS.INVALID_CHARACTERS]],
      ['letter O instead of zero', 'LT12100001110100100O', [ERRORS.INVALID_CHARACTERS]],
      ['Cyrillic letter instead of a digit', 'LT12100001110100100О', [ERRORS.INVALID_CHARACTERS]],
      ['special character #', 'LT12100001110100100#', [ERRORS.INVALID_CHARACTERS]],
      ['dashes between groups', 'LT12-1000-0111-0100-1000', [ERRORS.WRONG_LENGTH, ERRORS.INVALID_CHARACTERS]],
      ['dots between groups', 'LT12.1000.0111.0100.1000', [ERRORS.WRONG_LENGTH, ERRORS.INVALID_CHARACTERS]],
      ['emoji at the end', 'LT12\u{1F600}', [ERRORS.WRONG_LENGTH, ERRORS.INVALID_CHARACTERS]],
      ['several problems at once', 'XX1', [ERRORS.WRONG_LENGTH, ERRORS.WRONG_COUNTRY]],
    ];

    invalidIbans.forEach(([description, iban, expectedErrors]) => {
      it(`rejects: ${description}`, () => {
        result = validateLtIban(iban);
        expect(result.isValid).to.equal(false);
        expect(result.errors).to.have.members(expectedErrors);
      });
    });

    it('does not check the checksum when the format is already wrong', () => {
      // Same digits as a valid IBAN with one wrong character: only the format error is reported.
      result = validateLtIban('LT12100001110100100A');
      expect(result.errors).to.not.include(ERRORS.INVALID_CHECKSUM);
    });
  });

  // ---------------------------------------------------------------------------
  // 3. Checksum (mod 97): any single changed digit must be detected.
  //    One test per position is generated in a loop.
  // ---------------------------------------------------------------------------
  describe('Checksum: one changed digit is always detected', () => {
    for (let position = 2; position < REGISTRY_EXAMPLE.length; position += 1) {
      it(`changing the digit at position ${position} (counting from 0) makes the IBAN invalid`, () => {
        const nextDigit = (Number(REGISTRY_EXAMPLE[position]) + 1) % 10;
        const changed = REGISTRY_EXAMPLE.slice(0, position) + nextDigit + REGISTRY_EXAMPLE.slice(position + 1);

        expect(changed).to.not.equal(REGISTRY_EXAMPLE); // the test data really changed
        expect(changed).to.have.lengthOf(20); // and the format is still correct
        expect(validateLtIban(changed).errors).to.deep.equal([ERRORS.INVALID_CHECKSUM]);
      });
    }
  });

  // ---------------------------------------------------------------------------
  // 4. BOUNDARY VALUE ANALYSIS: length. The only correct length is 20.
  //    The numbers are written directly (not taken from IBAN_LENGTH), so a wrong
  //    limit in the code is caught by the tests.
  // ---------------------------------------------------------------------------
  describe('Boundary value analysis: length', () => {
    // [length, input, expected errors]
    const lengthCases = [
      [0, '', [ERRORS.EMPTY]],
      [1, 'L', [ERRORS.WRONG_LENGTH, ERRORS.WRONG_COUNTRY]],
      [2, 'LT', [ERRORS.WRONG_LENGTH]],
      [18, REGISTRY_EXAMPLE.slice(0, 18), [ERRORS.WRONG_LENGTH]],
      [19, REGISTRY_EXAMPLE.slice(0, 19), [ERRORS.WRONG_LENGTH]], // one less than needed
      [20, REGISTRY_EXAMPLE, []], //                                exactly right
      [21, `${REGISTRY_EXAMPLE}0`, [ERRORS.WRONG_LENGTH]], //       one more than needed
      [22, `${REGISTRY_EXAMPLE}00`, [ERRORS.WRONG_LENGTH]],
      [1000, `LT${'1'.repeat(998)}`, [ERRORS.WRONG_LENGTH]],
    ];

    lengthCases.forEach(([length, input, expectedErrors]) => {
      it(`length ${length} is ${expectedErrors.length === 0 ? 'valid' : 'invalid'}`, () => {
        expect(input).to.have.lengthOf(length); // check the test data itself

        result = validateLtIban(input);
        expect(result.isValid).to.equal(expectedErrors.length === 0);
        expect(result.errors).to.have.members(expectedErrors);
      });
    });

    it('constants contain the expected values (LT and 20)', () => {
      expect(COUNTRY_CODE).to.equal('LT');
      expect(IBAN_LENGTH).to.equal(20);
    });
  });

  // ---------------------------------------------------------------------------
  // 5. Empty strings and whitespace
  // ---------------------------------------------------------------------------
  describe('Empty and whitespace-only strings', () => {
    const emptyLike = [
      ['empty string', ''],
      ['one space', ' '],
      ['many spaces', '          '],
      ['a tab', '\t'],
      ['a new line', '\n'],
      ['a non-breaking space', ' '],
      ['mixed whitespace', ' \t\n  '],
    ];

    emptyLike.forEach(([description, input]) => {
      it(`${description} gives only the EMPTY error`, () => {
        result = validateLtIban(input);
        expect(result).to.deep.equal({ isValid: false, errors: [ERRORS.EMPTY] });
      });
    });
  });

  // ---------------------------------------------------------------------------
  // 6. Input formats: the same IBAN written in different ways must give the same result.
  //    Tests are generated for every valid IBAN x every format (5 x 8 = 40 tests).
  // ---------------------------------------------------------------------------
  describe('Input formats of a valid IBAN', () => {
    const groupsOfFour = (text) => text.match(/.{1,4}/g);
    const formats = [
      ['as is', (s) => s],
      ['groups of four with spaces', (s) => groupsOfFour(s).join(' ')],
      ['lowercase', (s) => s.toLowerCase()],
      ['lowercase in groups of four', (s) => groupsOfFour(s.toLowerCase()).join(' ')],
      ['mixed case', (s) => s.slice(0, 5).toLowerCase() + s.slice(5)],
      ['spaces around', (s) => `   ${s}   `],
      ['non-breaking spaces between groups', (s) => groupsOfFour(s).join(' ')],
      ['tabs between groups and a new line at the end', (s) => `${groupsOfFour(s).join('\t')}\n`],
    ];

    VALID_IBANS.forEach(([description, iban]) => {
      formats.forEach(([formatName, format]) => {
        it(`${description}: accepted when written ${formatName}`, () => {
          expect(validateLtIban(format(iban))).to.deep.equal({ isValid: true, errors: [] });
        });
      });
    });
  });

  // ---------------------------------------------------------------------------
  // 7. ROBUSTNESS: wrong data types and extreme input must not crash the function.
  // ---------------------------------------------------------------------------
  describe('Robustness: invalid data types', () => {
    const wrongTypes = [
      ['undefined', undefined],
      ['null', null],
      ['a number', 121000011101001000],
      ['zero', 0],
      ['NaN', NaN],
      ['Infinity', Infinity],
      ['true', true],
      ['false', false],
      ['an empty object', {}],
      ['an object with an iban field', { iban: REGISTRY_EXAMPLE }],
      ['an empty array', []],
      ['an array with a valid IBAN', [REGISTRY_EXAMPLE]],
      ['a function', () => REGISTRY_EXAMPLE],
      ['a Symbol', Symbol('iban')],
      ['a BigInt', 10n],
      ['a String object (new String)', new String(REGISTRY_EXAMPLE)],
    ];

    wrongTypes.forEach(([description, value]) => {
      it(`does not throw and returns NOT_A_STRING for ${description}`, () => {
        expect(() => validateLtIban(value)).to.not.throw();
        expect(validateLtIban(value)).to.deep.equal({
          isValid: false,
          errors: [ERRORS.NOT_A_STRING],
        });
      });
    });

    it('does not throw when called without arguments', () => {
      expect(() => validateLtIban()).to.not.throw();
      expect(validateLtIban().isValid).to.equal(false);
    });

    it('handles a very long string (1,000,000 characters) without crashing', () => {
      const huge = `LT${'1'.repeat(1000000)}`;
      expect(() => validateLtIban(huge)).to.not.throw();
      expect(validateLtIban(huge).errors).to.deep.equal([ERRORS.WRONG_LENGTH]);
    });
  });

  // ---------------------------------------------------------------------------
  // 8. Result structure
  // ---------------------------------------------------------------------------
  describe('Result structure', () => {
    it('valid IBAN: { isValid: true, errors: [] }', () => {
      result = validateLtIban(REGISTRY_EXAMPLE);
      expect(result).to.deep.equal({ isValid: true, errors: [] });
    });

    it('invalid IBAN: isValid is false and errors is not empty', () => {
      result = validateLtIban('LT00');
      expect(result.isValid).to.equal(false);
      expect(result.errors).to.not.be.empty;
    });

    it('returns a new object on every call (no shared state)', () => {
      const first = validateLtIban(REGISTRY_EXAMPLE);
      const second = validateLtIban(REGISTRY_EXAMPLE);
      expect(first).to.not.equal(second);
      expect(first.errors).to.not.equal(second.errors);
      expect(first).to.deep.equal(second);
    });

    it('isValid is true exactly when errors is empty (checked for many inputs)', () => {
      const samples = [
        ...VALID_IBANS.map(([, iban]) => iban),
        '',
        'LT',
        'LT131000011101001000',
        'EE382200221020145685',
        null,
        42,
      ];
      samples.forEach((sample) => {
        const { isValid, errors } = validateLtIban(sample);
        expect(isValid, `input: ${String(sample)}`).to.equal(errors.length === 0);
      });
    });
  });
});
