# Lithuanian IBAN Validator

JavaScript module for validating Lithuanian IBAN account numbers, with an automated unit test suite.

| Attribute      | Value                                          |
|----------------|------------------------------------------------|
| Module         | `src/validateLtIban.js`                        |
| Version        | 1.0.0                                          |
| Runtime        | Node.js `^20.19.0 \|\| >=22.12.0` (ES modules) |
| Test framework | Mocha 12, Chai 6                               |

## Table of Contents

1. [Overview](#1-overview)
2. [Project Structure](#2-project-structure)
3. [Business Context](#3-business-context)
4. [Functional Specification](#4-functional-specification)
5. [Requirements](#5-requirements)
6. [Installation and Execution](#6-installation-and-execution)
7. [Test Documentation](#7-test-documentation)
8. [Test Maintenance](#8-test-maintenance)
9. [Diagnostics](#9-diagnostics)
10. [Limitations](#10-limitations)

## 1. Overview

The module exports the function `validateLtIban`, which verifies that a value entered by a user is a
well-formed Lithuanian IBAN with a correct checksum. The repository also contains the automated unit
test suite for this function. The project is carried out as Practice Task 1 "Unit Testing", Part 1, Option A (a function similar to the examples discussed in practical classes).
This document is the reference for the behavior of the function, the
structure of the test suite and the rules for extending it.

**In scope:** format validation and checksum verification of Lithuanian IBANs.

**Out of scope:** confirming that an account exists, validating the bank code against a bank registry,
and IBANs of other countries (see [Limitations](#10-limitations)).

**Quick start**

```bash
npm ci
npm test
```

## 2. Project Structure

```
.
├── src/
│   └── validateLtIban.js         Function, constants and error messages
├── test/
│   └── validateLtIban.test.js    Unit test suite
├── .mocharc.json                 Mocha configuration (test file location)
├── package.json                  Project metadata, scripts, dependencies
├── package-lock.json             Fixed dependency versions
└── README.md                     Project documentation
```

| Layer  | Location                    | Responsibility |
|--------|-----------------------------|----------------|
| Module | `src/validateLtIban.js`     | Validation logic. Has no imports and no side effects. |
| Tests  | `test/validateLtIban.test.js` | Verification of the module. Imports from `src`, never the other way round. |

The name of a test file repeats the name of the module it verifies and ends with `.test.js`.
Mocha finds the tests with the pattern `test/**/*.test.js` (see `.mocharc.json`).

## 3. Business Context

Applications that collect bank account details (for example, for payouts, invoicing or direct debit
set-up) require the account number in IBAN format. An incorrectly entered account number leads to a
rejected or misdirected payment, which is usually discovered only after a delay.

`validateLtIban` is intended to be called at the point of data entry, before the value is submitted or
stored. It detects input errors immediately and returns the specific reasons, so that the user can
correct the value. The function has no external dependencies and performs no database, network or file
access. This allows it to be verified in isolation by automated tests.

### 3.1 Lithuanian IBAN structure

A Lithuanian IBAN consists of 20 characters.

| Positions | Length | Content                 | Example in `LT12 1000 0111 0100 1000` |
|-----------|--------|-------------------------|---------------------------------------|
| 1-2       | 2      | Country code            | `LT`                                  |
| 3-4       | 2      | Check digits            | `12`                                  |
| 5-9       | 5      | Bank code (digits)      | `10000`                               |
| 10-20     | 11     | Account number (digits) | `11101001000`                         |

## 4. Functional Specification

### 4.1 Interface

```js
validateLtIban(iban) // returns { isValid: boolean, errors: string[] }
```

**Parameters**

| Name   | Type | Description                                                           |
|--------|------|-----------------------------------------------------------------------|
| `iban` | any  | The value to validate. A value of any type other than string is rejected. |

**Return value**

| Field     | Type       | Description                                                                      |
|-----------|------------|----------------------------------------------------------------------------------|
| `isValid` | `boolean`  | `true` if the IBAN is correct, otherwise `false`.                                |
| `errors`  | `string[]` | Error messages in the order listed in section 4.4. Empty if `isValid` is `true`. |

The function does not throw exceptions. Invalid input of any type is reported through the return value.
Every call returns a new object.

**Exports of `src/validateLtIban.js`**

| Export            | Type       | Description |
|-------------------|------------|-------------|
| `validateLtIban`  | function   | The validation function described above. |
| `ERRORS`          | object     | Error message constants (section 4.4). |
| `COUNTRY_CODE`    | string     | Country code, `LT`. |
| `IBAN_LENGTH`     | number     | Required length, `20`. |

### 4.2 Processing sequence

1. The type of the value is checked (BR-1). If it is not a string, processing stops.
2. The value is normalized (BR-2).
3. The normalized value is checked for emptiness (BR-3). If it is empty, processing stops.
4. The format rules BR-4, BR-5 and BR-6 are all evaluated, and every violation is reported.
5. The checksum rule BR-7 is evaluated only if no format rule was violated.

### 4.3 Business rules

| ID   | Rule                                                                                         | Error constant       |
|------|----------------------------------------------------------------------------------------------|----------------------|
| BR-1 | The value must be a string.                                                                  | `NOT_A_STRING`       |
| BR-2 | All whitespace characters (spaces, tabs, line breaks, non-breaking spaces) are removed, and lowercase letters are converted to uppercase before validation. | not applicable |
| BR-3 | The normalized value must not be empty.                                                      | `EMPTY`              |
| BR-4 | The normalized value must be exactly 20 characters long.                                     | `WRONG_LENGTH`       |
| BR-5 | The first two characters must be the country code `LT`.                                      | `WRONG_COUNTRY`      |
| BR-6 | All characters after the country code must be digits.                                        | `INVALID_CHARACTERS` |
| BR-7 | The checksum must be correct (section 4.5).                                                  | `INVALID_CHECKSUM`   |

Additional provisions:

* Characters other than whitespace, for example hyphens and dots, are not accepted as separators.
* A single result may contain several errors from BR-4, BR-5 and BR-6. BR-1 and BR-3 each produce exactly one error.
* BR-7 is not evaluated for a malformed value, because a checksum of a malformed value has no meaning.

### 4.4 Error catalogue

| Constant             | Message                                          | Returned when |
|----------------------|--------------------------------------------------|---------------|
| `NOT_A_STRING`       | `IBAN must be a string`                          | BR-1 violated |
| `EMPTY`              | `IBAN must not be empty`                         | BR-3 violated |
| `WRONG_LENGTH`       | `IBAN must be exactly 20 characters long`        | BR-4 violated |
| `WRONG_COUNTRY`      | `IBAN must start with "LT"`                      | BR-5 violated |
| `INVALID_CHARACTERS` | `After the country code only digits are allowed` | BR-6 violated |
| `INVALID_CHECKSUM`   | `IBAN checksum is not correct`                   | BR-7 violated |

### 4.5 Checksum algorithm

The checksum follows ISO 7064 MOD 97-10, as used in ISO 13616 (IBAN).

1. Move the first four characters (country code and check digits) to the end of the value.
2. Replace each letter with a two-digit number: A = 10, B = 11, ... Z = 35.
3. Calculate the remainder of dividing the resulting number by 97.
4. The IBAN is correct if the remainder equals 1.

The number obtained in step 2 exceeds the safe integer range of JavaScript. The implementation therefore
calculates the remainder digit by digit.

The checksum detects any single incorrect digit and any transposition of two adjacent digits. It does not
detect every combination of several incorrect digits, and it does not confirm that the account exists.

### 4.6 Examples

| Input                        | Result                                       |
|------------------------------|----------------------------------------------|
| `"LT12 1000 0111 0100 1000"` | `{ isValid: true, errors: [] }`              |
| `"lt121000011101001000"`     | `{ isValid: true, errors: [] }`              |
| `"LT13 1000 0111 0100 1000"` | `isValid: false`, errors: `INVALID_CHECKSUM` |
| `"LT12 1000 0111 0100 100"`  | `isValid: false`, errors: `WRONG_LENGTH`     |
| `"EE38 2200 2210 2014 5685"` | `isValid: false`, errors: `WRONG_COUNTRY`    |
| `""`                         | `isValid: false`, errors: `EMPTY`            |
| `null`                       | `isValid: false`, errors: `NOT_A_STRING`     |

## 5. Requirements

| Component    | Requirement                                                                  |
|--------------|------------------------------------------------------------------------------|
| Node.js      | `^20.19.0 \|\| >=22.12.0` (the minimum version required by Mocha 12)         |
| npm          | Included with Node.js                                                        |
| Dependencies | Development only: `mocha` 12.x, `chai` 6.x. The module has no runtime dependencies. |

The project uses ES modules (`"type": "module"` in `package.json`). Dependency versions are fixed in
`package-lock.json`.

## 6. Installation and Execution

### 6.1 Installation

```bash
git clone https://github.com/20230003-hub/js-autotesting.git
cd js-autotesting
npm ci
```

### 6.2 Test execution

```bash
npm test
```

Expected result: 123 tests passed, 0 failed, exit code 0.

### 6.3 Command reference

| Command                          | Description                                                   |
|----------------------------------|---------------------------------------------------------------|
| `npm test`                       | Executes the complete test suite.                             |
| `npm test -- --grep "<pattern>"` | Executes only the tests whose full title matches the pattern. |
| `npm test -- --bail`             | Stops the execution at the first failed test.                 |

## 7. Test Documentation

The test suite is located in `test/validateLtIban.test.js`.

### 7.1 Test strategy

Each group of tests is classified in two ways: by category (the purpose of the check) and by type
(the expected outcome).

**Categories**

| Category   | Purpose |
|------------|---------|
| Smoke      | Confirm basic operability of the function. A failure at this level makes further results unreliable. |
| Domain     | Verify each business rule separately with valid and invalid values. |
| Boundary   | Verify the values at and next to the limits: lengths 19, 20 and 21, and empty values. |
| Robustness | Verify that input of an unexpected type or size is handled without an exception. |

**Types**

| Type     | Definition | Groups |
|----------|------------|--------|
| Positive | A valid IBAN is accepted and no errors are returned. | Domain tests: positive; Input formats of a valid IBAN; length 20 in Boundary value analysis; part of Smoke tests and Result structure |
| Negative | An invalid value is rejected and the specific errors are returned. | Domain tests: negative; Checksum: one changed digit; Robustness: invalid data types; part of Smoke tests and Result structure |
| Boundary | A value at or next to a limit of the specification: length 19, 20, 21, or an empty value. | Boundary value analysis: length; Empty and whitespace-only strings |

### 7.2 Test data

The test data consists of the public example from the IBAN registry and synthetic numbers.
No real bank accounts are used. The check digits of all valid numbers were calculated independently of the
function under test (using `BigInt` arithmetic), so the tests do not reproduce the algorithm they verify.

### 7.3 Test inventory

| Group                              | Category           | Type                                      | Tests | Scope |
|------------------------------------|--------------------|-------------------------------------------|-------|-------|
| Smoke tests                        | Smoke              | Positive, negative                        | 4     | Function exists, result structure, one valid and one invalid IBAN. |
| Domain tests: positive             | Domain             | Positive                                  | 6     | Valid IBANs: registry example and synthetic numbers. |
| Domain tests: negative             | Domain             | Negative                                  | 16    | Each rule violated separately: incorrect check digits (13, 00, 99), other countries (Estonian, German), transposed country code, missing country code, letters and special characters in the numeric part (Latin, Cyrillic, `#`), hyphens, dots, emoji, combined errors. |
| Checksum: one changed digit        | Domain, generated  | Negative                                  | 18    | One digit changed at each position from 2 to 19 (counting from 0). Every change must be detected. |
| Boundary value analysis: length    | Boundary           | Boundary (positive at 20, negative otherwise) | 10 | Lengths 0, 1, 2, 18, 19, 20, 21, 22 and 1000, and the values of the exported constants. |
| Empty and whitespace-only strings  | Boundary           | Boundary, negative                        | 7     | Empty string, spaces, tab, line break, non-breaking space, mixed whitespace. |
| Input formats of a valid IBAN      | Domain, generated  | Positive                                  | 40    | 5 valid IBANs in 8 notations (grouped, lowercase, mixed case, surrounding spaces, tabs, non-breaking spaces). |
| Robustness: invalid data types     | Robustness         | Negative                                  | 18    | `undefined`, `null`, numbers, `NaN`, `Infinity`, booleans, objects, arrays, function, `Symbol`, `BigInt`, `String` object, call without arguments, string of 1,000,000 characters. |
| Result structure                   | Domain             | Positive, negative                        | 4     | Result shape, independence of repeated calls, consistency of `isValid` and `errors`. |
| **Total**                          |                    |                                           | **123** | |

### 7.4 Traceability of business rules

| Rule | Verified by the groups |
|------|------------------------|
| BR-1 | Robustness: invalid data types; Result structure |
| BR-2 | Input formats of a valid IBAN; Empty and whitespace-only strings |
| BR-3 | Empty and whitespace-only strings; Boundary value analysis: length |
| BR-4 | Boundary value analysis: length; Domain tests: negative |
| BR-5 | Domain tests: negative |
| BR-6 | Domain tests: negative |
| BR-7 | Checksum: one changed digit; Domain tests: positive; Domain tests: negative |

### 7.5 Test suite architecture

* Tests are organized in nested `describe` blocks, one block for each group in section 7.3.
* Repeating checks are table-driven. Each row of a table contains the input and the expected result
  and produces one test. Adding a case requires adding a row.
* Two groups are generated programmatically: a loop over the positions of the IBAN (checksum group) and the
  combination of two lists, valid IBANs and notations (input formats group).
* The boundary values are written as literal numbers and not read from the constants of the module.
  A wrong limit in the module is therefore detected by the tests.
* Each generated length case first verifies that the test value has the declared length.
* Error messages are imported from the module (`ERRORS`), so the tests do not duplicate message texts.
* Each test case is self-contained: the input, the expected result and the label are in the same row,
  and no case depends on another case or on the order of execution.

### 7.6 Reusable test elements

New tests use the existing elements listed below instead of introducing duplicates.

| Element             | Location                          | Purpose |
|---------------------|-----------------------------------|---------|
| `ERRORS`            | Imported from `src`               | The only source of expected error messages. |
| `COUNTRY_CODE`, `IBAN_LENGTH` | Imported from `src`     | Verified by one constant test. Not used to calculate boundary values. |
| `REGISTRY_EXAMPLE`  | Test file, module level           | Base valid IBAN for generated cases (length cases, changed digits). |
| `VALID_IBANS`       | Test file, module level           | Valid numbers as `[label, iban]`. Used by positive tests and by the input formats group. |
| `invalidIbans`      | Group "Domain tests: negative"    | Rows `[label, input, expected errors]`. |
| `lengthCases`       | Group "Boundary value analysis: length" | Rows `[length, input, expected errors]`. |
| `emptyLike`         | Group "Empty and whitespace-only strings" | Rows `[label, input]`. |
| `formats`           | Group "Input formats of a valid IBAN" | Rows `[notation name, function]`. |
| `wrongTypes`        | Group "Robustness: invalid data types" | Rows `[label, value]`. |
| `result`            | Top-level variable                | Holds the result of the current test. Reset in `beforeEach`. |

### 7.7 Test conventions

| Area         | Convention |
|--------------|------------|
| Structure    | The top-level `describe` is named after the function. Nested `describe` blocks are named after the category and the subject, for example `Domain tests: negative (invalid IBANs)`. |
| Test titles  | A title states the input and the expected outcome in the present tense, for example `rejects: wrong check digits (13 instead of 12)`. |
| Names        | Shared module-level data is written in `UPPER_SNAKE_CASE`. Tables local to a group are written in `camelCase`. |
| Tables       | A row is an array. The first element is the label (or the length) used in the test title, followed by the input and, where applicable, the expected result. |
| Assertions   | Chai `expect` style only. A list of errors is compared with `deep.equal` when the order matters and with `have.members` when it does not. |
| Expected values | Taken from the specification (section 4), never copied from the actual output of the function. |
| Error messages  | Referenced through `ERRORS`. Literal message texts are not used in tests. |
| Boundary values | Written as literal numbers. Both sides of every limit are covered. |
| Test data    | Only the registry example and synthetic numbers. Real account numbers are not used. |
| State        | Tests do not share mutable state. Per-test state is reset in `beforeEach`. |

### 7.8 Lifecycle hooks

An IBAN is sensitive financial data and must not be written to logs. The hooks verify that the function
produces no console output.

| Hook         | Action |
|--------------|--------|
| `before`     | Replaces `console.log`, `console.warn` and `console.error` with call counters. Runs once. |
| `beforeEach` | Resets the counter and the `result` variable, so that tests do not depend on each other. |
| `afterEach`  | Asserts that no console method was called during the test. |
| `after`      | Restores the original console methods. Runs once. |

### 7.9 Verification of test effectiveness

To confirm that the tests detect defects, each of the following changes was applied to the module
separately, the test suite was executed, and the original code was restored afterwards.
All injected defects were detected.

| Injected defect                                        | Result                           |
|--------------------------------------------------------|----------------------------------|
| Length 21 instead of 20                                | 79 tests failed                  |
| `>=` instead of `!==` in the length check              | 83 tests failed                  |
| `<=` instead of `!==` in the length check              | 84 tests failed                  |
| Checksum compared with 0 instead of 1                  | 49 tests failed                  |
| Incorrect letter value (A = 11 instead of 10)          | 50 tests failed                  |
| Country code `LV` instead of `LT`                      | 85 tests failed                  |
| Case conversion removed                                | 15 tests failed                  |
| Only plain spaces removed (tabs and line breaks kept)  | 14 tests failed                  |
| Type check removed                                     | 18 tests failed                  |
| Empty value check removed                              | 8 tests failed                   |
| Letters accepted after the country code                | 3 tests failed                   |
| `console.log(iban)` added to the function              | Detected by the `afterEach` hook |

## 8. Test Maintenance

### 8.1 Procedure for adding a test

1. Identify the business rule (BR-n, section 4.3) that the new case verifies.
2. Select the matching group in section 7.3. Create a new group only if no existing group fits.
3. Add a row to the table of that group (section 7.6). Add a separate `it` only if the case does not fit a table.
4. Take expected error messages from `ERRORS` and expected results from the specification.
5. Run the group with `npm test -- --grep "<group>"`, then the complete suite with `npm test`.
6. Update the documentation as described in section 8.4.

### 8.2 Self-check list

Before a test is accepted, the following must be true.

- [ ] The title states the input and the expected outcome.
- [ ] The expected value follows from the specification, not from the observed output.
- [ ] The test does not depend on other tests or on the order of execution.
- [ ] Error messages are taken from `ERRORS`.
- [ ] For a limit, both sides are covered, and the limit is written as a literal number.
- [ ] The test data contains no real account numbers.
- [ ] The test fails when the corresponding rule is temporarily broken in the module.
- [ ] The complete suite passes, and the counts in sections 6.2 and 7.3 are updated.

### 8.3 Examples

**Title and expected message**

```js
// Incorrect: the title does not describe the case, the message text is duplicated
it('test 3', () => {
  expect(validateLtIban('LT131000011101001000').errors[0]).to.equal('IBAN checksum is not correct');
});

// Correct
it('rejects: wrong check digits (13 instead of 12)', () => {
  expect(validateLtIban('LT131000011101001000').errors).to.deep.equal([ERRORS.INVALID_CHECKSUM]);
});
```

**Boundary value**

```js
// Incorrect: a wrong constant in the module moves the expectation together with it
[IBAN_LENGTH + 1, `${REGISTRY_EXAMPLE}0`, [ERRORS.WRONG_LENGTH]],

// Correct: the limit of the specification is written explicitly
[21, `${REGISTRY_EXAMPLE}0`, [ERRORS.WRONG_LENGTH]],
```

**New case**

```js
// Incorrect: a new copy of a test body for every new input
it('rejects a plus sign', () => {
  const result = validateLtIban('LT12100001110100100+');
  expect(result.isValid).to.equal(false);
  expect(result.errors).to.include(ERRORS.INVALID_CHARACTERS);
});

// Correct: one new row in the table "invalidIbans"
['plus sign in the numeric part', 'LT12100001110100100+', [ERRORS.INVALID_CHARACTERS]],
```

### 8.4 Impact of changes

| Change                           | Required updates |
|----------------------------------|------------------|
| Business rule added or changed   | `src/validateLtIban.js`; `ERRORS` if the set of errors changes; sections 4.3 and 4.4; tests of the matching group; sections 7.3 and 7.4. |
| Test case added                  | Row in the matching table; count in section 7.3; total in section 6.2. |
| Test group added                 | New `describe` block; rows in sections 7.3 and 7.4; total in section 6.2. |
| Dependency updated               | `package.json` and `package-lock.json`; section 5. |

## 9. Diagnostics

| Task                                  | Method |
|---------------------------------------|--------|
| Run a single group of tests           | `npm test -- --grep "Robustness"` |
| Run a single test during development  | Temporarily replace `it(` with `it.only(`. Remove `.only` before committing. |
| Output diagnostic values in a test    | The console methods are replaced while the hooks are active. Use `process.stdout.write(...)` or temporarily disable the hooks. |

## 10. Limitations

* Only Lithuanian IBANs (`LT`) are supported.
* The bank code is checked for format only (digits), not against a list of existing banks.
* A correct checksum does not confirm that the account exists or belongs to a particular person.
* Separators other than whitespace are not accepted.
