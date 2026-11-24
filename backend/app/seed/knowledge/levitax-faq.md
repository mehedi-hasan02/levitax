# Levitax FAQ

> Answers to common questions from finance teams and auditors using Levitax. These answers describe how the demo works; they are not legal advice.

## Does the AI assistant calculate the tax?

No. Every TDS and VDS amount is calculated by code from the rate table for the service and the fiscal year of the payment date. The assistant calls the calculation tool and explains the result, showing the fiscal year, the rates and the law reference. It never does the arithmetic itself.

## Where do the rates come from?

Rates come from the rates module, which keeps one row per service and fiscal year, with slabs where the rate depends on the amount. Each row has a law reference. The demo data contains sample rates for FY 2025-26 and FY 2026-27; they are not official rates.

## Which fiscal year does a payment use?

The fiscal year of the payment date. The Bangladeshi fiscal year runs from 1 July to 30 June, so a payment on 15 November 2026 uses FY 2026-27 rates.

## What does pending, deposited and certificate due mean?

A payment is pending when the tax has been deducted but not yet deposited. It is deposited when the challan numbers and the deposit date are recorded. It is certificate due when it is deposited but the certificate to the vendor has not yet been issued.

## Why is a vendor flagged for a missing TIN or BIN?

A vendor without a TIN may require a higher withholding rate, and a vendor without a BIN cannot give a valid VAT invoice. Levitax flags both so the team can ask the vendor for the number. The flag does not change the calculation; review the case with your tax adviser.

## Who can change data in Levitax?

There are three roles. Admins can create and change vendors, rates, payments and deadlines. Accountants and auditors can read everything and use the assistant, but cannot change records. This keeps an audit trail of who changed what.

## How do I see what is due this month?

Open the dashboard or ask the assistant about upcoming deadlines. The deadlines list shows TDS deposits, VDS deposits, VAT returns and withholding tax returns with their due dates, days left and whether they are overdue.

## What happens if the assistant cannot find an answer?

For questions about the law, the assistant only answers from the documents in the Levitax knowledge base and cites the document and section it used. If nothing relevant is found, it says that the knowledge base does not cover the question instead of guessing.

## Is my data shared with the AI provider?

Only the text needed to answer the question is sent: your message, the recent conversation, and the results of the tools the assistant called. Passwords and access tokens are never sent.
