## ADDED Requirements
### Requirement: Checkout can be paid on the same phone
While a payment code is open, the checkout SHALL list what Premium includes. On a phone-width screen it SHALL also offer to save the QR code as a picture, through the share sheet where the browser has one and as a download otherwise, and say how to use it.

#### Scenario: Paying on the phone that shows the code
- **WHEN** a user on a phone taps "Save the QR code"
- **THEN** the picture of that order's code is offered for saving and the checkout stays open

#### Scenario: Computer
- **WHEN** the checkout is open at desktop width
- **THEN** the save button is not shown
