# search-visibility Specification

## Purpose

How search engines find, read and list the public pages: the opening guides, the sitemap, the home page and result texts.

## Requirements

### Requirement: Opening guide pages
The system SHALL serve, for every library course, one static page in Vietnamese and one in English that is readable without
JavaScript, built only from the course's own data, and linked to the course in the app and to its other language.

#### Scenario: Visitor from a search result
- **WHEN** a visitor opens `/khai-cuoc/phong-thu-sicilian`
- **THEN** the page shows the Sicilian's plan, ideas, board and variations, and a button that opens the course

#### Scenario: New course
- **WHEN** a course is added to the library without a Vietnamese guide name
- **THEN** the tests fail

### Requirement: Crawl information
The system SHALL publish a sitemap of the public pages and all guides with their language alternates, a robots file that
names it, a canonical address without query parameters on every page, and a link preview image. Personal pages SHALL be
marked noindex and left out of the sitemap.

#### Scenario: Invite link shared
- **WHEN** a crawler opens `/?ref=CODE`
- **THEN** the canonical address is the home page without the code

#### Scenario: Personal page
- **WHEN** a crawler opens `/settings`
- **THEN** the response says noindex

### Requirement: Home page is indexable
The home page SHALL keep its own address, title and heading for a first-time visitor, instead of sending them to the
noindex onboarding address, and SHALL link to the opening guides.

#### Scenario: Crawler that runs JavaScript
- **WHEN** a visitor without any data opens `/`
- **THEN** the address stays `/`, the title is the site's, and the page has a link to the opening guides

### Requirement: Search result text
Every guide SHALL have a unique title of at most 60 characters and its own description.

#### Scenario: Long opening name
- **WHEN** the name leaves no room for the usual ending
- **THEN** a shorter ending is used instead of a cut-off title

### Requirement: Language of a request without a preference
The server SHALL answer in the saved language, else the browser's, and in Vietnamese when the request names none.

#### Scenario: Crawler
- **WHEN** a request has no language cookie and no Accept-Language header
- **THEN** the title and the `lang` attribute are Vietnamese
