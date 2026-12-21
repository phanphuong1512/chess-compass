## ADDED Requirements

### Requirement: Delete a repertoire
The user SHALL be able to delete a repertoire from its page or its card, after confirming. The system
SHALL delete it on the server first, with its moves, cards, review logs and deviations, and only then
on the device. When the server delete fails the repertoire SHALL stay and the user SHALL be told.

#### Scenario: Server refuses
- **WHEN** the delete request fails on the server
- **THEN** the repertoire is still listed and the user sees "Could not delete repertoire."
