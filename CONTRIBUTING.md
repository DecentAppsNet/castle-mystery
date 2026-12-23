# Contributing

This file is for AI agents.

# Refactoring

## File Summary Comments

* Every eligible file should have a concise comment at the top that has the following:
  * one-sentence description of what kind of functionality the file should include. Use a grouping concept rather than just restating all the current functionality.
  * This statement `If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes.`
* An "eligible" file is a Typescript file that is not: a test file, a .tsx file, a file inside a `types` folder, or a type-focused file whose primary purpose is declaring types, unions, or enum-like value sets.
* In particular, files inside `types` folders and subfolders such as `src/game/types/`, `src/game/types/itineraryEvents/` are not eligible for file summary comments, even if they also include small helpers such as `duplicate*()` or `createDefault*()`.
* Here is an example of a file summary comment:

```Javascript
/* This file groups room-focused drawing helpers. 
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */
```

### Grouping Concept vs Functionality Restatement

Provide a grouping concept or domain rather than restating what functionality currently exists within a file. This signals where new functionality is meant to be added. Suppose a file contains two exported functions for drawing a roof with thatches or shingles. A good grouping concept is "This file groups drawing helpers for rooves." rather than "This file groups drawing helpers for rooves with styles including thatches and shingles." In the former example, a design decision being made in the grouping concept that signals the file is also the right place for future roof styles, e.g. parapets.

## Type Definition Helpers

* Type definition files generally may not include functions other than a limited set that are highly coupled to the type definition: `createDefault*()`, `duplicate*()`, and `are*Equal()`. Create these type-coupled functions only when code needs them.
* Put these functions with the type definition because changes to the type will likely require simultaneous changes to its defaulting, duplication, or equality behavior.

## Refactoring Large Files

* If a file contains more than 500 lines of code, ask the user if they want to refactor that file. You don't need to interrupt a running task - just ask at the next graceful opportunity, e.g., at the end of completing a request.
* When refactoring a large file, look for an optimal set of sub-files (refactored portions of original file in a new file) and propose to the user. 
  * A good sub-file will have a name that easily describes its scope, e.g. "levelIinteraryLoader". If it's difficult for a single file name to describe the scope, that's a sign that scope is not good for grouping.
  * A good sub-file will encapsulate functionality as private functions within the file, so that it becomes easier to think about the file in terms of its exported functions.
  * If there are a number of files that could be usefully encapsulated inside of a folder, propose this in your plan. For example, say `roomDrawUtil.ts` is the exclusive caller of a set of files like `roomRoofDrawUtil.ts` and `roomPanelDrawUtil.ts`. This set of files could be moved to a new `/src/game/drawing/rooms/` folder.
* Get agreement from the user before implementing the refactor.
* All created sub-files should contain the file summary comment.
* The file from which sub-files were created should have its file summary comment updated.

## Encapsulated Modules

* If a folder contains an `index.ts` file, that folder is an encapsulated module.
* Code inside the encapsulated module, including code in its subfolders, may call functions in the module's files without going through the API exported from `index.ts`.
* Code outside the encapsulated module may only access the module's functionality through functions exported from `index.ts`.
* Exception: any type definitions or helper functions exported from files in a `types` subfolder may be imported directly.

## Import Paths

* If a relative import path would contain more than one `..` segment, use an `@`-alias-based path instead.

# Testing

Distinguish between temporary and durable tests. Temporary tests can be used to validate the behavior of freshly-implemented code. Durable tests are meant to continuously validate against contracts over many scopes of work and, to some extent, document the intended behavior of functions.

## Temporary Tests

* Add under `/tempTests`.
* You can write as many tests as you find useful for validation.
* The tests may be tightly coupled to the implementation and use Vite's capabilities for spying.
* The tests may aggressively mock functions and modules.
* When the scope of work is complete:
  * Review temporary tests to see if any are valuable to be converted to durable tests.
  * Delete the temporary tests.

## Durable Tests

Durable tests verify exported contracts through real code paths. There is no guidance distinction between "unit" and "integration" tests: a focused test may naturally grow to exercise multiple collaborating modules as implementation boundaries change.

### Commands

* Use `npm run check:baseline` for baseline and final full-project validation. It runs build, all tests, and Knip sequentially, stopping on the first failure. It accepts no command-line arguments.
* Use `npm test` for a human-readable full-suite run.
* Use `npm run test:all` when only full-suite tests are needed. It uses the verbose reporter with serial, single-worker execution.
* Use `npm run test:file -- path/to/test.ts` for a focused run with concise output.

Use command exit codes as the authoritative pass/fail result. `check:baseline` prints each npm invocation, its underlying command, and its result; full stdout/stderr is captured in `tempTests/last-build-output.txt`, `tempTests/last-test-all-output.txt`, and `tempTests/last-check-unused-output.txt`. Read those logs with workspace tools for failure diagnostics, test totals, or successful-run warnings. Logs are replaced each invocation; skipped checks are marked as not run, not passed.

### Guidelines

* Prefer not to mock. Only mock file I/O, network I/O, operating-system functions, or other behavior that is non-deterministic or leaves persistent side effects.
* Do not add tests for drawing or rendering files. Their results are visual, contract-based tests are usually not practical, and implementation-coupled tests are low value.
* If a drawing file depends on non-visual logic that would be valuable to test, refactor that logic into a separate non-drawing file and test that file instead.
* Only test exported functions.
* Put imports at the top of the file.
* Place tests in the nearest relevant `__tests__` folder. When a test primarily covers one file, name it `fileName.test.ts` after that file.
* Use a file name or tested area at the top-level `describe()` according to the scope of the behavior.
* When organizing tests around one file, nest `describe('functionName()')` blocks under the top-level file block. Alternatively, if it is more meaningful to group tests around a use case area rather than function name, e.g. `adding and removing elements`, the second-level-nested blocks can be described that way, rather than by function name.
* Keep each test focused on one behavior.
* Inline one-line test setup instead of extracting it into a helper function. Use test helpers only when they replace multiple lines and materially improve readability.
* Prefer separate, explicit test cases over parameterized tests such as `it.each()` or loops. Some repetition is acceptable when it improves readability and makes individual cases easier to debug.
* Order tests from simpler and more fundamental behavior to more complex behavior.
* For tests that depend on random number generation, use `setSeed()` so results are repeatable.

### Low-Test-Value Files

Low-test-value files are files matching one or more of these criteria:

* The testable contract is visual in nature, such as UI elements or canvas drawing.
* The file is primarily glue code that integrates calls to other files that are more properly testable elsewhere.
* All files within `interactions` folders are considered low-test-value glue code.

Guidelines:

* Low-test-value files should be ignored from code coverage.
* In this project, low-test-value files commonly include `.tsx` files and files whose main purpose is drawing or rendering.
* Do not add tests for drawing or rendering files. Confirm those results with manual visual testing instead.
* AI agents must not launch browsers, including integrated or headless browsers. Leave manual visual testing to the user and report any visual checks that remain outstanding.
* If a drawing or rendering file contains logic with a meaningful non-visual contract, extract that logic into a separate file and test the extracted file instead of the drawing file.
* Low-test-value files may be excluded from coverage either with an in-source coverage ignore comment or with project-level coverage configuration. Prefer project configuration when excluding a broad category such as all `.tsx` files.
* For file-level exclusion with Vitest's V8 coverage, place a comment such as `/* v8 ignore file -- @preserve */` at the top of the file.
* For smaller in-file exclusions with Vitest's V8 coverage, use comments such as `/* v8 ignore next -- @preserve */` or a `/* v8 ignore start -- @preserve */` / `/* v8 ignore stop -- @preserve */` pair.
* When using an in-source coverage ignore comment, add a short explanation of why the code is being excluded.
* If a file contains a mix of low-test-value code and other code, split it into separate files when practical so the low-test-value file can be ignored from coverage.
* If splitting a mixed file is impractical, put the low-test-value code into a designated coverage-ignore section within the file.
* If logic can be refactored out of a low-test-value file into a testable file without making the original file harder to understand, do that. The low-test-value file can then remain excluded from coverage, while the extracted logic should still be covered by tests.

## Durable and Temporary Test Safety

* Do not add filesystem access to tests. Tests should not read or write files directly.
* Do not add shell commands or subprocess execution to tests.
* Do not add network calls to tests.
* AI agents and automated tools must follow the same rule: do not introduce filesystem, shell, subprocess, or network access into tests.
* Temporary tests under `/tempTests` may not inherit the same TypeScript path-alias and raw-import setup as files under `src/`. Prefer relative imports there, and if a diagnostic needs `*.md?raw` imports, add or reference a local `.d.ts` declaration in `/tempTests` rather than assuming existing project declarations will be visible.
* If a test needs authored fixture content, import the fixture as text instead of loading it from the filesystem at runtime.
* Import complete authored documents from fixtures. Tests may make small, localized inline replacements to a base fixture when the replacement is the behavior under test.
* Don't use files under `/public` as fixtures, as these are not designed to be coupled to tests.
* Put substantial authored content, malformed document structures, and changes spanning multiple sections in dedicated fixtures.
* If code under test would otherwise perform filesystem, shell, subprocess, or network I/O, mock that boundary rather than performing the real operation.

# Shell Execution Safety

* AI agents should not put generated source code (e.g., Python, JS, and other programming languages distinct from shell command syntaxes) into shell execution requests.
* AI agents should not use flow control statements in shell execution requests. I don't want to be overly prescriptive here, but the gist is that shell execution requests should look like a series of programs to execute rather than programming logic.
* AI agents should favor IDE-provided tools over shell execution requests, if there is no significant advantage to using one or the other.
* AI agents should favor shell execution requests specifying NPM run scripts over bespoke commands, if there is no significant advantage to using one or the other.
* For the build/test/unused-code baseline, use `npm run check:baseline` rather than chaining the individual commands. Do not add pass-through arguments, output filters, or shell wrappers to retrieve or shorten its output; read the project-local logs instead.
* Do not modify `scripts/checkBaseline.ts` without discussing the change with the user first.
* If a shell execution request with a bespoke command seems likely to be reused in the future, propose to the user the creation of an NPM run script to encapsulate the request. In this way, the user can review and approve the run script one time, and treat all future shell requests for that script as requiring less review.
* If the constraints above are ambiguous or difficult to work with, discuss with the user to find a solution.

# Assertions

* Assertions are for debug-only invariant checking: conditions that should always be true if the code is valid.
* Use assertions to catch debug errors that should be investigated and fixed, not to handle expected error conditions.
* Do not use assertions for normal validation of user input, authored content, network responses, or other failure modes that are expected to happen sometimes and should produce a real error path.
* Code inside an assertion must never modify state or produce side effects. Assertion expressions and helper functions should be pure checks only.
* Write assertion-related code with the assumption that assertions will compile out of production builds later. Do not rely on assertion code to preserve behavior needed at runtime.
* Do not use the verb `assert` in helper-function names. Prefer names that describe the predicate being checked, such as `areItineraryEventsInOrder()`.
* Import assertion functions from `decent-portal`.

# Fetching at Run-Time

* No fetches to services outside of the host domain are allowed.
* All calls to fetch() should call a URL that has been normalized with the baseUrl() function.
* The call to baseUrl() should be made near or on the same line as the call to fetch(). It should not be made outside the function that fetch() is called. (It is done this way so we can clearly see that every call to fetch() has baseUrl() normalization on its parameter.)
* Any alternative ways of performing network I/O other than calling the fetch() function should not be used.

## Function Organization

* Function definitions should be sequenced in call order so that if function A calls function B, function B appears earlier in the file than function A.
* If that ordering is impossible because of cyclical calls, the functions should be refactored to remove the cycle. Self-recursive functions are allowed.
* Don't keep unused functions in the code.
* Functions should only be exported if used outside the file they are declared in.
* Private, unexported functions are prefixed with `_`.
* A function containing more than 10 lines should divide its body into logical blocks separated by blank lines. Prefix each block with a concise comment explaining that block's purpose, rather than narrating individual statements.

## ID Normalization

* Any variable whose name includes `Id` may only be assigned a normalized ID value or `null`.
* Raw authored or user-provided text should not be stored in a variable whose name includes `Id`. Normalize it first, or keep it in a variable named `...Text`, `...Name`, or `...Ref` until normalization happens.
* When code reads a non-null value from a variable whose name includes `Id`, it may assume the value is already normalized.
* Code must not redundantly call `normalizeId()` or `normalizeOptionalId()` on a non-null `...Id` variable.
* If a code path wants a debug guard for that invariant, use an `assert()`-based check instead of re-normalizing the `...Id` variable.
* Use the normalization utilities in `src/game/idUtil.ts` when converting raw text into normalized IDs.

## CSS

* `vh` should be used as the default unit for fixed lengths and dimensions, even widths. ("vw" can be used if the measurement truly is meant to be tied to viewport width.) The use of "vh" is less about tying sizes to viewport height, and more about finding a general size for scaling that keeps layout reasonably constant in a non-scrolling web app. Reusing VH for width tends to preserve intended aspect ratios.
* `rem` should be used for blocks of text of sentence or paragraph length. `vh` should still be used for smaller text such as labels or button captions.
* `px` should not be used unless there is a strong case that a non-scaling pixel length is appropriate for layout.
* `!important` should not be used unless there is a strong case to be made for it.

## Preferred Types

Depart from these conventions when there is a clear benefit.

* For string- or number-keyed lookups, prefer named index signatures (e.g., `type IdLookup = { [id: string]: string | undefined }`) over `Map` or `Record`. Include `| undefined` when a key may be absent so TypeScript requires handling that possibility.
* Prefer `null` over `undefined` to represent an expected absence of a value. Reserve `undefined` for unassigned values or values originating from external APIs (e.g., React callbacks or DOM APIs).

## Using RegEx

* All RegExs should be encapsulated in a function whose name describes what the RegEx does.
* Regex function names should be fairly complete self-descriptions, for example `findWhiteSpaceEnclosedNumber()` rather than `findNumber()`.
* If the function name would become excessively long, or still would not describe the full logic clearly, prefer non-regex code and optionally call smaller regex helper functions inside that logic.
* All regex functions need tests.
* Prefer general-purpose regex helper functions where possible and put them in `src/common/regExUtil.ts`.
* When use-case-specific logic is needed, prefer a non-regex function in the feature file that composes shared regex helpers from `src/common/regExUtil.ts`.
