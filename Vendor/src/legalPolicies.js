export const LEGAL_UPDATED = '5 November 2026';
export const LEGAL_NOTICE = 'Draft for review by qualified legal counsel before publication.';

export const legalPolicies = {
  terms: {
    title: 'Terms and Conditions',
    intro: 'These draft terms describe general access to CountryDrive. Vendor obligations are further described in the Vendor Terms and the policies linked below.',
    sections: [
      ['Platform role', 'CountryDrive provides digital tools for hosts to list vehicles and coordinate rental requests. The platform’s legal role, the identity of the rental contracting parties, and any agency relationship require owner and legal confirmation.'],
      ['Accounts and access', 'Keep account, contact, ownership, and verification information accurate. Protect credentials and report suspected unauthorized access. Access may depend on the verification and vehicle eligibility checks actually required by the platform.'],
      ['Listings and rentals', 'Listings, availability, pricing, booking status, payment status, and platform actions are subject to the live platform workflow and booking-specific terms. Do not rely on draft policy text to override a booking record or applicable law.'],
      ['Payments and disputes', 'Commission, payable earnings, settlement eligibility, deductions, cancellation handling, and dispute procedures are not promised by this draft and must match confirmed commercial terms.'],
      ['Open legal details', '[REQUIRES OWNER CONFIRMATION] Identify the operating legal entity, governing law, dispute forum, service-of-notice details, platform role, and complete liability and warranty terms.'],
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    intro: 'This draft describes information that may be processed when vendors use the portal. Final purposes, retention periods, and legal bases require review against deployed systems and applicable law.',
    sections: [
      ['Information used', 'The platform may process vendor account and contact details, business and payout information, identity/KYC records, vehicle and document information, bookings, communications, and technical usage data needed to operate the service.'],
      ['How information is used', 'Information may support account security, vendor and vehicle verification, listings, booking coordination, payment and settlement administration, customer support, claims, fraud prevention, and legal compliance.'],
      ['Sharing', 'Relevant booking information may be shared with a customer and relevant service providers supporting identity checks, payment processing, communications, hosting, or security, subject to the arrangements actually in place.'],
      ['Retention and requests', 'Retention periods, data-hosting locations, and the process for access, correction, deletion, objection, or grievance requests must be confirmed. Use the verified contact route once published.'],
      ['Open privacy details', '[REQUIRES OWNER CONFIRMATION] Confirm the data controller, legal bases, processors, cross-border transfers, retention schedule, privacy contact, and statutory rights applicable to each region.'],
    ],
  },
  cookies: {
    title: 'Cookie Policy',
    intro: 'The consent controls currently remember your selection in this browser. The portal code does not currently register optional analytics or marketing trackers.',
    sections: [
      ['Strictly necessary', 'Essential storage may be used for security, authentication, and remembering your cookie choice. These functions cannot be switched off in the preferences panel.'],
      ['Preferences', 'Preference storage is optional. This consent interface does not currently enable a separate preference cookie or any tracker when you opt in.'],
      ['Analytics and marketing', 'Analytics and marketing categories are not shown because no such integrations were found in the current Vendor portal. If those integrations are added, this policy and consent controls must be updated before they are activated.'],
      ['Changing your choice', 'Use “Cookie settings” in the footer to review and save a different choice. Your selection is stored in this browser’s local storage; it is not synchronized to an account or another device.'],
      ['Open details', '[REQUIRES OWNER CONFIRMATION] Confirm any cookies or browser storage set by deployed authentication, payment, hosting, or other third-party services.'],
    ],
  },
  refunds: {
    title: 'Refund and Cancellation Policy',
    intro: 'This draft does not promise a refund or payout. Applicable booking and vendor terms must be confirmed and shown before the affected transaction.',
    sections: [
      ['Booking cancellations', 'The applicable customer cancellation terms, booking status, payment status, and reason for cancellation determine the handling of a booking. Do not make an off-platform commitment that conflicts with confirmed terms.'],
      ['Refund handling', 'Refund eligibility, amount, deductions, authorization, and processing method must be determined under verified booking terms and applicable law. A payment-provider status alone does not establish entitlement.'],
      ['Vendor consequences', 'Vendor cancellation, no-show, and any related payment or account consequences require confirmed commercial rules and must not be inferred from this draft.'],
      ['Open details', '[REQUIRES OWNER CONFIRMATION] Publish the cancellation schedule, vendor/customer responsibility, refund calculation and authority, dispute window, and any effect on settlement.'],
    ],
  },
  contact: {
    title: 'Contact, Grievance and Privacy Requests',
    intro: 'Use the in-product Vendor support feature where available. Do not rely on unverified phone numbers, addresses, or email addresses.',
    sections: [
      ['Vendor support', 'For a listing, booking, payout, verification, or account issue, use the support feature available in the signed-in Vendor portal. Availability and response commitments require confirmation.'],
      ['Privacy requests and grievances', 'Use the verified privacy/grievance contact details to be published below. Do not include passwords, full payment credentials, or unnecessary identity documents.'],
      ['Required publication details', '[REQUIRES OWNER CONFIRMATION] Legal entity name; support email and phone; postal address; privacy or grievance officer name/title and contact; operating hours; complaint acknowledgement and resolution timelines; and any required regulator details.'],
    ],
  },
  'vendor-terms': {
    title: 'Vendor / Host Terms of Service',
    intro: 'These vendor-specific draft terms supplement the general Terms and Conditions.',
    sections: [
      ['Authority and account', 'You must have authority to list each vehicle and provide accurate ownership, registration, insurance, tax, payout, and contact information as required. Keep credentials secure and report unauthorized account access.'],
      ['Listings and availability', 'Keep vehicle descriptions, rates, location, restrictions, images, documents, and calendar availability accurate. Do not advertise a vehicle as available when it cannot be supplied under the confirmed booking.'],
      ['Bookings', 'Review booking details and act through the platform’s supported status and handover workflow. Do not treat a request, pending payment, or unverified payment as a completed rental.'],
      ['Customer and vehicle care', 'Handle customer information only for the rental and platform purposes. Meet applicable legal, safety, verification, inspection, pickup, and return obligations that are confirmed in the operating policies.'],
      ['Open terms', '[REQUIRES OWNER CONFIRMATION] Confirm vendor eligibility, commercial relationship, representations, insurance, service-level commitments, liability allocation, termination, governing law, and dispute terms.'],
    ],
  },
  'vehicle-eligibility': {
    title: 'Vehicle Listing and Eligibility Requirements',
    intro: 'Vehicles are subject to platform review and applicable legal requirements. The final accepted vehicle classes and documents must be confirmed by the owner.',
    sections: [
      ['Accurate listing', 'Provide accurate make, model, registration, condition, location, photos, pricing, included usage, deposit, and restrictions. Correct or remove outdated information promptly.'],
      ['Documents and eligibility', 'Provide valid registration, insurance, fitness, pollution, and other vehicle documents required for the vehicle and jurisdiction. Do not list a vehicle without authority to make it available for rental.'],
      ['Safety and condition', 'Maintain the vehicle in safe, roadworthy condition and disclose known defects or restrictions. Do not accept a booking if the vehicle cannot safely meet the confirmed rental.'],
      ['Availability and rates', 'Keep availability, rates, fees, included distance, and operating restrictions current. The terms shown to the customer at booking must be the terms applied to that booking.'],
      ['Open requirements', '[REQUIRES OWNER CONFIRMATION] Confirm eligible vehicle types, minimum/maximum vehicle age, required documents, review criteria, inspection frequency, and listing suspension rules.'],
    ],
  },
  'vendor-standards': {
    title: 'Vendor Responsibilities and Service Standards',
    intro: 'These standards are a draft operational guide and do not create an unverified response-time guarantee.',
    sections: [
      ['Booking communication', 'Respond to booking and support messages through approved channels, provide accurate instructions, and promptly flag a safety, availability, or schedule issue.'],
      ['Handover', 'Verify the booking and required customer eligibility using the supported workflow. Record vehicle condition and required pickup details, provide keys and relevant operating instructions, and do not hand over to an unauthorized person.'],
      ['During and after rental', 'Remain reachable for material vehicle issues. Complete the return inspection using factual records and communicate any proposed charge with supporting evidence under the confirmed process.'],
      ['Professional conduct', 'Treat customers fairly, protect their information, avoid discrimination and harassment, and do not request unauthorized payments or move required platform transactions off-platform.'],
      ['Open standards', '[REQUIRES OWNER CONFIRMATION] Define communication targets, pickup readiness, inspection evidence, accessibility expectations, escalation coverage, and consequences for repeated failures.'],
    ],
  },
  'commission-payouts': {
    title: 'Commission, Fees, Earnings and Payout Policy',
    intro: 'No commission rate, earnings amount, deduction, settlement eligibility, or payout timeline is guaranteed by this draft. Refer only to verified commercial terms and actual settlement records.',
    sections: [
      ['Calculation basis', 'The applicable commission and any platform or payment fees must be disclosed in the vendor agreement or transaction detail. Booking gross value is not necessarily vendor earnings.'],
      ['Earnings and adjustments', 'Earnings may depend on captured customer payments, completed booking events, refunds, cancellations, adjustments, disputes, and applicable deductions. Use the actual ledger and settlement records rather than estimated dashboard metrics.'],
      ['Payout and tax', 'Payout eligibility, required account details, withholding, tax documentation, settlement method, thresholds, and timing must be confirmed by the owner and applicable law.'],
      ['Reconciliation', 'Review transaction references and raise a discrepancy through the supported vendor support route. Do not submit full bank credentials in a support message.'],
      ['Open commercial terms', '[REQUIRES OWNER CONFIRMATION] Specify commission rate and basis, fee/tax treatment, earning recognition, payout schedule, minimum threshold, reserves, deductions, failed payout handling, and statement dispute period.'],
    ],
  },
  'vendor-cancellations': {
    title: 'Vendor Cancellation and No-Show Policy',
    intro: 'This draft does not establish penalties or compensation. The actual cancellation and no-show rules must be disclosed in the vendor agreement and booking terms.',
    sections: [
      ['Availability commitment', 'Keep the calendar current and notify the platform as soon as a confirmed booking cannot be fulfilled. Use the supported cancellation workflow and provide accurate reasons.'],
      ['Customer no-show', 'Record the relevant arrival and communication details and follow the booking-specific no-show process. Do not independently retain or charge an amount unless expressly authorized by confirmed terms.'],
      ['Consequences and payment', 'Refunds, vendor earnings, service measures, penalties, and account restrictions depend on the confirmed policy and applicable law; none are promised here.'],
      ['Open policy details', '[REQUIRES OWNER CONFIRMATION] Define notice windows, valid reasons, evidence, customer/vendor no-show handling, cancellation charges, rebooking/refund responsibilities, and appeal process.'],
    ],
  },
  'inspection-claims': {
    title: 'Vehicle Inspection, Damage and Claims Policy',
    intro: 'Document vehicle condition accurately. This draft does not promise insurance coverage or decide liability.',
    sections: [
      ['Pickup condition', 'Complete the supported pickup inspection before the rental begins. Record dated condition information and odometer/fuel details as requested, and make the information available to the customer.'],
      ['Return condition', 'Inspect promptly after return, compare against the pickup record, and document any new damage or missing item with clear evidence. Distinguish pre-existing wear from new damage.'],
      ['Claims', 'Report safety incidents, collision, theft, or damage through the supported process. Preserve evidence and follow applicable authority and insurer reporting requirements.'],
      ['Charges and deposit', 'Any proposed deduction or charge must follow the confirmed booking terms and evidence process. The customer should have a defined way to question a disputed finding.'],
      ['Open claims details', '[REQUIRES OWNER CONFIRMATION] Confirm inspection timelines and evidence, wear standards, claim review authority, insurer/coverage details, deductible/excess, deposit deductions, appeals, and resolution targets.'],
    ],
  },
  'vendor-verification': {
    title: 'Vendor Verification and KYC Information',
    intro: 'Verification requirements depend on the vendor type, vehicle, and applicable law. Do not submit documents except through the platform’s secure verification flow.',
    sections: [
      ['Information requested', 'The platform may request identity, contact, business, bank/payout, tax, ownership, vehicle registration, insurance, and compliance details to review vendor and listing eligibility.'],
      ['Accuracy and updates', 'Provide genuine, current, legible information and notify the platform when relevant information expires or changes. Do not alter or falsify a document.'],
      ['Review and access', 'Verification may be pending, approved, rejected, or require additional information according to the actual workflow. Submission alone is not approval and does not guarantee listing or payout eligibility.'],
      ['Handling and retention', 'Documents should be submitted through the designated secure upload flow. Access, retention, deletion, processors, and appeal process require confirmation in the Privacy Policy and operating procedures.'],
      ['Open requirements', '[REQUIRES OWNER CONFIRMATION] Confirm vendor categories, mandatory fields/documents, verification provider, review times, rejection reasons, retention schedule, and correction/appeal channel.'],
    ],
  },
  'vendor-disputes': {
    title: 'Vendor Dispute and Support Policy',
    intro: 'This draft explains how to raise a vendor issue without promising a decision or response deadline.',
    sections: [
      ['Submit a request', 'Use the support feature in the signed-in Vendor portal. Include a booking or transaction reference, issue category, concise facts, and relevant evidence.'],
      ['Sensitive information', 'Do not include passwords, complete card or bank credentials, or customer data not needed to assess the issue. Submit KYC documents only through the designated secure workflow.'],
      ['Review process', 'The platform may review booking, payment, inspection, and communication records and may request information from affected parties. Interim steps and final decisions depend on the applicable terms and law.'],
      ['Escalation', 'A separate escalation or appeal channel, review authority, and response targets must be confirmed and published. Continue to comply with urgent safety or legal obligations while a dispute is pending.'],
      ['Open details', '[REQUIRES OWNER CONFIRMATION] Publish support coverage, complaint acknowledgement/response targets, appeal route, escalation owner, and any independent dispute or statutory process.'],
    ],
  },
};

export const vendorLegalLinks = [
  { slug: 'vendor-terms', label: 'Vendor Terms' },
  { slug: 'privacy', label: 'Privacy Policy' },
  { slug: 'cookies', label: 'Cookie Policy' },
  { slug: 'commission-payouts', label: 'Payout and Commission Policy' },
  { slug: 'vendor-cancellations', label: 'Cancellation and Claims Policy' },
  { slug: 'contact', label: 'Help Center / Contact Support' },
  { slug: 'vehicle-eligibility', label: 'Vehicle Listing and Eligibility' },
  { slug: 'vendor-standards', label: 'Vendor Responsibilities' },
  { slug: 'inspection-claims', label: 'Inspection and Damage Claims' },
  { slug: 'vendor-verification', label: 'Vendor Verification and KYC' },
  { slug: 'vendor-disputes', label: 'Vendor Disputes and Support' },
  { slug: 'terms', label: 'General Terms and Conditions' },
  { slug: 'refunds', label: 'Refund and Cancellation Policy' },
];
