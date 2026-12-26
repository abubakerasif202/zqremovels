import { movingRates } from './business.mjs';

// Piano moves are assessed case by case (owner-confirmed 2026-11-30): no promise that a piano, a grand piano or an
// access path can be accepted, no lifting-equipment promise and no fixed piano price.
const pianoQuoteFactors =
  'piano type, dimensions and approximate weight, pickup and delivery access, stairs, doorway clearances, lifts, the equipment needed, handling complexity and the availability of suitable movers';

export const zqServicePages = [
  {
    slug: 'furniture-removals-adelaide',
    title: 'Furniture Removals Adelaide | Single Item & Bulky Movers',
    description:
      'Furniture removals Adelaide for sofas, beds, whitegoods, antiques, bulky items and careful placement, with access reviewed before quoting.',
    canonical: '/furniture-removals-adelaide/',
    type: 'service',
    hero:
      'Furniture removals in Adelaide work best when item size, access, wrapping, and placement are planned before the truck arrives.',
    sections: [
      'For furniture-only moves, list each item and describe the access at both addresses. Sofas, beds, wardrobes, dining tables, whitegoods, antiques, mirrors, and office pieces all need a different handling plan from standard cartons.',
      'ZQ Removals scopes furniture jobs around the actual access path: stairs, lifts, parking, tight turns, long carries, and whether pieces need disassembly or additional wrapping. That keeps the quote practical and reduces avoidable double handling on move day.',
    ],
    faq: [
      {
        question: 'Can ZQ Removals move a single item in Adelaide?',
        answer:
          'Yes. Single-item furniture moves can be quoted when the item, pickup suburb, delivery suburb, access, stairs or lifts, and timing are supplied clearly.',
      },
      {
        question: 'What furniture details should I include in the quote request?',
        answer:
          'Include the item type, approximate size, whether it disassembles, pickup and delivery access, stairs, lift details, parking notes, and any fragile or high-finish surfaces.',
      },
      {
        question: 'Do furniture removals need packing support?',
        answer:
          'Some do. Mirrors, glass, artwork, antiques, polished timber, and awkward pieces may need wrapping, edge protection, or extra staging before loading.',
      },
      {
        question: 'Can furniture removals be combined with a house move?',
        answer:
          'Yes. Furniture-only handling can be scoped by itself or folded into a broader house, apartment, office, or interstate move brief.',
      },
      {
        question: 'What affects the cost of furniture removals in Adelaide?',
        answer:
          'Cost is shaped by item size, weight, access, stairs, lift use, parking, travel distance, wrapping needs, crew size, and whether disassembly or reassembly is required.',
      },
    ],
  },
  {
    slug: 'apartment-removals-adelaide',
    title: 'Apartment Removals Adelaide | Lift & Access',
    description:
      'Apartment removals Adelaide planned around service lifts, loading zones, stairs, shared corridors and building access. Send details for a moving quote.',
    canonical: '/apartment-removals-adelaide/',
    type: 'service',
    hero:
      'Apartment removals depend on building access more than distance, so the move plan needs lifts, loading zones, stairs, corridors, and timing confirmed early.',
    sections: [
      'Adelaide apartment moves can involve service-lift windows, strata rules, shared loading bays, tight hallways, and strict parking conditions. A short move can still run poorly if those details are not confirmed before booking.',
      'ZQ Removals plans apartment relocations around the building rules and the furniture profile. We ask for lift access, stair count, carry distance, loading instructions, and any fragile items so the quote reflects the real route through the property.',
    ],
    faq: [
      {
        question: 'Do I need to book the lift before the movers arrive?',
        answer:
          'If the building has a service lift or fixed move windows, book it as early as possible and include the approved time in the quote brief.',
      },
      {
        question: 'Can you help with stairs in Adelaide apartments?',
        answer:
          'Yes. Stairs can be included in the quote when the number of flights, landing space, item size, and parking distance are supplied upfront.',
      },
      {
        question: 'What should I tell building management before an apartment move?',
        answer:
          'Confirm loading areas, lift bookings, move windows, protection requirements, parking rules, and whether the movers need induction or concierge instructions.',
      },
      {
        question: 'Do apartment removals include furniture protection?',
        answer:
          'Furniture protection can be scoped into the move, especially for tight corridors, polished surfaces, mirrors, glass, and bulky items.',
      },
      {
        question: 'Which Adelaide apartment areas need extra access planning?',
        answer:
          'CBD towers, Glenelg apartments, Mawson Lakes units, Norwood townhouses, and North Adelaide shared-entry buildings often need more detailed access notes.',
      },
    ],
  },
  {
    slug: 'local-removalists-adelaide',
    title: 'Local Removalists Adelaide | Suburb Movers',
    description:
      'Local removalists in Adelaide for suburb-to-suburb moves, apartments, homes, furniture, access planning and moving quote review.',
    canonical: '/local-removalists-adelaide/',
    type: 'service',
    hero:
      'Local Adelaide moves still need proper planning because parking, stairs, lifts, inventory, and suburb timing can change the whole day.',
    sections: [
      'Local removalists Adelaide searches usually come from customers moving between nearby suburbs who still want the job handled carefully. A short distance does not remove access risk, bulky furniture, garage stock, or apartment rules.',
      'ZQ Removals scopes local moves around the route, property type, item list, and timing. Whether the move runs from Glenelg to Norwood, Salisbury to Mawson Lakes, or Marion to the CBD, the quote is stronger when the access details are captured first.',
    ],
    faq: [
      {
        question: 'What counts as a local Adelaide move?',
        answer:
          'A local move usually stays within metropolitan Adelaide or nearby suburbs, but the final plan still depends on route, access, inventory, and schedule availability.',
      },
      {
        question: 'Can a short local move still need two movers?',
        answer:
          'Yes. Crew size depends on furniture weight, stairs, parking, loading distance, time pressure, and whether items need protection or disassembly.',
      },
      {
        question: 'Do local removalists help with apartments and townhouses?',
        answer:
          'Yes. Local moves can include apartments, units, townhouses, family homes, offices, and furniture-only jobs when access is described clearly.',
      },
      {
        question: 'How do I make a local moving quote more accurate?',
        answer:
          'Send both suburbs, property types, access notes, large items, date preference, packing needs, and any heavy or fragile pieces.',
      },
      {
        question: 'Do you cover northern and southern Adelaide suburbs?',
        answer:
          'Yes. ZQ Removals can review local Adelaide routes across northern, southern, eastern, western, coastal, and CBD-adjacent suburbs subject to schedule and scope.',
      },
    ],
  },
  {
    slug: 'moving-company-adelaide',
    title: 'Moving Company Adelaide | ZQ Removals',
    description:
      'Moving company Adelaide for house, apartment, office, furniture and packing support with careful planning before quote approval.',
    canonical: '/moving-company-adelaide/',
    type: 'service',
    hero:
      'Choosing a moving company in Adelaide should come down to quote clarity, careful handling, practical access planning, and reliable communication.',
    sections: [
      'Before choosing an Adelaide moving company, compare the written estimate and the details each provider asks you to confirm. The right provider should ask for the details that change the job: suburbs, property type, access, item list, timing, packing, and any heavier or fragile pieces.',
      'ZQ Removals is positioned around practical planning rather than vague promises. We connect house removals, apartment moves, office relocations, furniture handling, packing support, and interstate routes into one clear quote path.',
    ],
    faq: [
      {
        question: 'What should I look for in an Adelaide moving company?',
        answer:
          'Look for a clear written quote, practical access questions, careful furniture handling, direct communication, and a service path that matches your actual move type.',
      },
      {
        question: 'Does ZQ Removals handle both homes and offices?',
        answer:
          'Yes. ZQ Removals can review house, apartment, furniture, office, packing, and interstate move briefs across Adelaide and South Australia.',
      },
      {
        question: 'Why does access planning matter when choosing movers?',
        answer:
          'Stairs, lifts, parking, long carries, tight streets, loading docks, and building rules can change labour time and how furniture should be protected.',
      },
      {
        question: 'Can I request a moving estimate?',
        answer:
          'Yes. Send the route, inventory, property type, access notes, date, and packing needs so the team can review a moving estimate.',
      },
      {
        question: 'What local details should I include in a moving enquiry?',
        answer:
          'Provide both pickup and delivery suburbs, the property types, parking, stairs or lifts, and your preferred date so the team can assess the move.',
      },
    ],
  },
  {
    slug: 'services/adelaide-cbd-apartment-removalists',
    title: 'Adelaide CBD Apartment Removalists | Lift Access | ZQ Removals',
    description:
      'Adelaide CBD apartment removalists specializing in lift bookings, loading zones, tight parking windows, and apartment move planning.',
    canonical: '/services/adelaide-cbd-apartment-removalists/',
    type: 'service',
    hero:
      'Adelaide CBD apartment moves need lift windows, parking control, and clear load sequencing before move day.',
    sections: [
      'For city apartments and mixed-use buildings, confirm the building access rules alongside your item list.',
      'ZQ Removals reviews the building notes, access path, inventory, and timing manually so your estimate accounts for building access and the time required.',
      'It also suits apartment, high-rise, commercial, fragile item, and interstate moving when the pickup or delivery side runs through the CBD.',
    ],
    processSteps: [
      {
        title: 'Confirm the building window',
        copy: 'Check lift bookings, loading zone rules, parking, and any concierge or building-management instructions before the crew is assigned.',
        points: ['Lift access and loading zones reviewed', 'Parking and carry distance confirmed', 'Move window aligned with building rules'],
      },
      {
        title: 'Review the city brief',
        copy: 'Manually review the inventory, fragile items, and access path so the moving estimate reflects the real apartment job.',
        points: ['Inventory and item sizes listed', 'Manual quote review before booking', 'No hourly slow-walking or hidden surprises'],
      },
      {
        title: 'Load and place by priority',
        copy: 'Sequence the furniture, hallway protection, and destination placement so the move stays calm inside the approved window.',
        points: ['Priority items unloaded first', 'Common-area protection maintained', 'Final placement checked before handover'],
      },
    ],
    faq: [
      {
        question: 'What details help Adelaide CBD apartment removalists quote accurately?',
        answer:
          'Lift bookings, loading zones, stair counts, parking, carry distance, property type, and fragile items should all be supplied before the quote review.',
      },
      {
        question: 'Do city apartment moves need manual quote review?',
        answer:
          'Yes. The CBD often adds access and timing variables, so manual review keeps the moving estimate aligned with the real job.',
      },
      {
        question: 'Can you handle office or mixed-use CBD moves?',
        answer:
          'Yes. CBD jobs often mix apartments, offices, studios, and fragile items, so the route and access brief should be reviewed as one plan.',
      },
      {
        question: 'Can a CBD enquiry include an office move?',
        answer:
          'Yes. Include workstation and furniture lists, building access, parking, and your preferred restart timing so the team can assess the commercial move.',
      },
    ],
  },
  {
    slug: 'office-removalists-adelaide',
    title: 'Commercial Office Removalists Adelaide | Downtime Planning',
    description:
      'Commercial office removalists Adelaide with dock access, lift bookings, labelled unload order, IT handling and restart planning reviewed.',
    canonical: '/office-removalists-adelaide/',
    type: 'service',
    hero:
      'Office moves need a stable plan for desks, monitors, files, and restart timing before a single workstation is touched.',
    sections: [
      'For office and mixed-use moves, confirm downtime, dock access, and the labelled unload order.',
      'ZQ Removals reviews the move manually before quoting so you do not get a vague hourly estimate or a moving-day surprise.',
      'It suits office, clinic, studio, high-rise, fragile item, and interstate moving where the business handover needs to stay orderly.',
    ],
    processSteps: [
      {
        title: 'Confirm downtime and access',
        copy: 'Map the move window, loading dock, lift booking, after-hours access, and site contacts before any quote is finalised.',
        points: ['Downtime window confirmed', 'Dock and lift access reviewed', 'Site contacts captured early'],
      },
      {
        title: 'Review the business brief',
        copy: 'List desks, IT equipment, files, and fragile items so the team can scope the commercial move manually and fairly.',
        points: ['Workstations and monitors mapped', 'Files and archives separated', 'No hourly slow-walking'],
      },
      {
        title: 'Stage the restart order',
        copy: 'Unload by team, zone, or priority room so the office can come back online in a controlled sequence.',
        points: ['Zone-based unload sequence', 'Priority equipment first', 'Handover checked before sign-off'],
      },
    ],
    faq: [
      {
        question: 'Can you move our office after hours?',
        answer:
          'After-hours and weekend office moves can be assessed subject to availability. The quote should confirm access, crew timing, and restart priorities first.',
      },
      {
        question: 'Do you handle IT equipment and workstations?',
        answer:
          'Yes. Monitors, docks, printers, desk groups, and other standard office equipment can be included when they are listed in the brief.',
      },
      {
        question: 'How do you avoid hidden moving-day surprises?',
        answer:
          'By reviewing the access path, inventory, downtime window, and destination requirements manually before the quote is approved.',
      },
      {
        question: 'Can packing be added to an office move?',
        answer:
          'Yes. Packing can be scoped into the brief when files, peripherals, or fragile equipment need extra protection before the move.',
      },
    ],
  },
  {
    slug: 'services/furniture-bulky-item-removalists-adelaide',
    title: 'Bulky Item Removalists Adelaide | Careful Handling | ZQ Removals',
    description:
      'Furniture and bulky item removalists Adelaide for sofas, beds, wardrobes, whitegoods, and fragile pieces with moving estimate review.',
    canonical: '/services/furniture-bulky-item-removalists-adelaide/',
    type: 'service',
    hero:
      'Bulky furniture needs the item size, access path, wrapping needs, and placement plan reviewed before the move is booked.',
    sections: [
      'List sofas, beds, wardrobes, whitegoods, antiques, mirrors, and any bulky or fragile pieces in your request.',
      'A manual review keeps the quote aligned with stairs, lifts, parking, long carries, disassembly, and the need for extra wrapping.',
      'It connects naturally to house, apartment, office, and interstate moving when one heavy item becomes part of a wider brief.',
    ],
    processSteps: [
      {
        title: 'Measure the item profile',
        copy: 'Confirm size, weight, finish, disassembly needs, and whether the item needs extra wrapping or padding before quoting.',
        points: ['Size and finish noted', 'Disassembly checked', 'Wrapping scope confirmed'],
      },
      {
        title: 'Review access and handling',
        copy: 'Map stairs, lifts, long carries, parking, and tight turns so the job is scoped around the real handling path.',
        points: ['Access path documented', 'Long carries considered', 'Parking and placement reviewed'],
      },
      {
        title: 'Move with protection',
        copy: 'Load carefully, keep fragile pieces protected, and place the item cleanly at destination without unnecessary rework.',
        points: ['Protection applied in transit', 'Placement planned ahead', 'No hidden moving-day surprises'],
      },
    ],
    faq: [
      {
        question: 'Can ZQ Removals move a single bulky item in Adelaide?',
        answer:
          'Yes. Single-item bulky moves can be quoted when the item, pickup suburb, delivery suburb, access, and timing are supplied clearly.',
      },
      {
        question: 'What should I include in the quote request?',
        answer:
          'Item type, approximate size, whether it disassembles, access notes, stairs, lift details, parking, and any fragile or high-finish surfaces.',
      },
      {
        question: 'How do you protect furniture during the move?',
        answer:
          'Wrapping, edge protection, blankets, and a planned load order help protect furniture and bulky items during transit.',
      },
      {
        question: 'Can furniture-only handling be combined with a house or office move?',
        answer:
          'Yes. Bulky item handling can be quoted by itself or folded into a broader house, apartment, office, or interstate brief.',
      },
    ],
  },
  {
    slug: 'services/interstate-removalists-adelaide',
    title: 'Interstate Removalists Adelaide | Route Planning',
    description:
      'Interstate removalists Adelaide for long-distance moves with origin access, route planning, packing scope and destination handover reviewed.',
    canonical: '/services/interstate-removalists-adelaide/',
    type: 'service',
    hero:
      'Interstate moving should be scoped around both addresses, packing needs, and delivery windows before the truck leaves Adelaide.',
    sections: [
      'For moves leaving South Australia, confirm both addresses, the item list, and handover timing.',
      'ZQ Removals manually reviews the inventory, access, and destination details so pricing and the agreed scope can be confirmed before moving day.',
      'It suits house, apartment, office, fragile item, and commercial moves when the destination needs precise timing and careful handover.',
    ],
    processSteps: [
      {
        title: 'Confirm both addresses',
        copy: 'Review pickup and delivery property types, access notes, parking, and handover timing before the booking is approved.',
        points: ['Origin and destination checked', 'Access at both ends reviewed', 'Timing windows captured early'],
      },
      {
        title: 'Scope the route and packing',
        copy: 'Lock in the route, inventory, fragile items, and packing requirements so the interstate quote stays clean and predictable.',
        points: ['Packing scope included', 'Route timing reviewed', 'Manual quote review completed'],
      },
      {
        title: 'Deliver with a clear handover',
        copy: 'Sequence the load for transit, then deliver and place the items with the destination handover already planned.',
        points: ['Load order staged for transit', 'Destination access followed', 'Confirm pricing before moving day'],
      },
    ],
    faq: [
      {
        question: 'What makes an interstate quote more accurate?',
        answer:
          'Pickup and delivery suburbs, property types, access, stairs, lifts, parking, inventory volume, and packing scope all improve quote accuracy.',
      },
      {
        question: 'Do both addresses matter on an interstate move?',
        answer:
          'Yes. The origin and destination both affect access, parking, carry distance, and handover timing, so both ends should be reviewed together.',
      },
      {
        question: 'Does interstate packing need extra planning?',
        answer:
          'Usually yes. Longer transit windows make wrapping, labelling, and the load sequence more important for fragile or high-value items.',
      },
      {
        question: 'How do you avoid hidden moving-day surprises?',
        answer:
          'The route, inventory, access, and timing are reviewed manually first so the quote reflects the actual interstate brief before departure.',
      },
    ],
  },
  {
    slug: 'services/piano-movers-adelaide',
    title: 'Piano Movers Adelaide | Piano Removalists | ZQ Removals',
    description:
      'Piano movers Adelaide, assessed case by case. Send the piano type, dimensions, photos and access details so we can confirm whether we can quote the move.',
    canonical: '/services/piano-movers-adelaide/',
    type: 'service',
    hero:
      'Need to move a piano in Adelaide? Send instrument and access details before booking. We assess each move individually and confirm whether we can quote it.',
    sections: [
      'Pianos are heavy, awkward and sensitive to knocks, so the plan starts with the instrument and the route it has to travel. Tell us the piano type, its approximate size and both addresses before booking.',
      'Upright, grand and digital pianos differ in shape, weight and handling. Say which you have, and send the make and model if you know it. No piano type is accepted by default: the team reviews each instrument and its access before confirming whether the move can be quoted.',
      'Access matters as much as the piano. Measure the front door and any internal doorways, count the steps and turns, note stairs or landings, and check for gravel, grass, ramps or uneven paths. Clear the route and decide where the piano will sit at the destination. Photograph the tightest turn from both directions, and include the doorway opening and landing depth so the team can assess the route rather than relying on the number of steps alone.',
      'In your enquiry, include both addresses, the piano type, dimensions and approximate weight, photos of the piano and of the access path, any stairs, doorway clearances and lifts at either end, and whether the piano is part of a larger move. If the piano needs tuning after the move, arrange that with your own piano technician.',
      `Every piano move is assessed case by case. Whether the move can be accepted, and what it would cost, depends on the ${pianoQuoteFactors}. Not every piano or access path can be accommodated, and there is no fixed piano price.`,
      'Send photos and details first. The team reviews them, then confirms whether the move can be quoted and what crew, equipment and handling it would need before anything is booked.',
    ],
    processSteps: [
      {
        title: 'Assess instrument & access',
        copy: 'Confirm piano type (e.g. upright, organ), weight, dimensions, and path details like stairs, turns, and flooring types at both ends.',
        points: ['Piano type and dimensions noted', 'Staircases and tight turns measured', 'Floor surfaces and protection discussed'],
      },
      {
        title: 'Wrap and secure',
        copy: 'Confirm the handling and protection requirements with the team after they have reviewed the instrument and access photos.',
        points: ['Protection requirements confirmed', 'Handling requirements reviewed', 'Securing for transport discussed'],
      },
      {
        title: 'Safe transport & placement',
        copy: 'Confirm pickup and delivery access, the proposed placement, and any restrictions before approving the move.',
        points: ['Loading access confirmed', 'Position in the truck discussed', 'Destination placement confirmed'],
      },
    ],
    faq: [
      {
        question: 'Do you move grand pianos in Adelaide?',
        answer:
          'Grand piano moves are assessed case by case and cannot be promised in advance. Send the piano type, dimensions, approximate weight, photos and access details; the team confirms whether the move can be accepted before you book.',
      },
      {
        question: 'Is moving an upright piano different from moving a grand piano?',
        answer:
          'Yes. An upright is tall and compact but can be difficult to turn on stairs and landings, while a grand piano has a long, curved body and needs a different handling plan. Send photos, the make and model and the access path for either type, and the team will confirm whether the move can be accepted before you book.',
      },
      {
        question: 'What details do you need for a piano moving quote?',
        answer:
          'Provide the piano type, dimensions and approximate weight, photos of the piano and of the access path at both pickup and delivery (especially any stairs, steps, doorway clearances, lifts or narrow turns), and your preferred date.',
      },
      {
        question: 'Does piano moving require a special crew size?',
        answer:
          'Crew, equipment and handling requirements depend on the instrument, the access and the availability of suitable movers. The team confirms these, and whether the move can be accepted, after reviewing your photos and dimensions.',
      },
      {
        question: 'Will my piano need tuning after the move?',
        answer:
          'Ask your piano technician whether tuning or other care is needed after relocation. Include any handling instructions from the manufacturer or technician in your enquiry.',
      },
      {
        question: 'What do piano movers in Adelaide charge?',
        answer:
          `Piano moves are quoted case by case, so there is no fixed piano price. The quote depends on the ${pianoQuoteFactors}. Send photos and details so the team can confirm whether the move can be quoted.`,
      },
    ],
  },
];

export const zqServiceIntentProfiles = {
  'furniture-removals-adelaide': {
    primaryKeyword: 'furniture removals Adelaide',
    secondaryKeywords: ['furniture movers Adelaide', 'single item removals Adelaide', 'careful furniture moving Adelaide'],
    searchIntent: 'furniture-led move planning and item protection',
    uniqueAngle: 'focuses on item size, disassembly, wrapping, tight access, and placement rather than a full-house move template',
    conversionCTA: 'Request a furniture removals quote',
  },
  'apartment-removals-adelaide': {
    primaryKeyword: 'apartment removals Adelaide',
    secondaryKeywords: ['apartment movers Adelaide', 'unit removals Adelaide', 'high-rise movers Adelaide'],
    searchIntent: 'shared-building access and lift-aware move planning',
    uniqueAngle: 'turns lift bookings, loading zones, stairs, corridors, and building rules into details for an accurate estimate',
    conversionCTA: 'Scope an apartment move',
  },
  'local-removalists-adelaide': {
    primaryKeyword: 'local removalists Adelaide',
    secondaryKeywords: ['local movers Adelaide', 'Adelaide local moving company', 'suburb to suburb movers Adelaide'],
    searchIntent: 'suburb-to-suburb local moving quote research',
    uniqueAngle: 'keeps short-distance moves tied to parking, access, item list, suburb timing, and the support needed',
    conversionCTA: 'Plan a local Adelaide move',
  },
  'moving-company-adelaide': {
    primaryKeyword: 'moving company Adelaide',
    secondaryKeywords: ['Adelaide moving company', 'moving services Adelaide', 'Adelaide removal company'],
    searchIntent: 'provider comparison across house, furniture, apartment, office, and packing needs',
    uniqueAngle: 'positions service choice around quote clarity, access planning, handling standards, and the actual move type',
    conversionCTA: 'Compare a scoped moving quote',
  },
  'services/adelaide-cbd-apartment-removalists': {
    primaryKeyword: 'Adelaide CBD apartment removalists',
    secondaryKeywords: ['CBD apartment movers Adelaide', 'tower movers Adelaide', 'high-rise apartment removals'],
    searchIntent: 'city apartment access and lift-aware moving',
    uniqueAngle: 'centres lift windows, loading zones, parking, and a manual quote review before the move is booked',
    conversionCTA: 'Scope a CBD apartment move',
  },
  'office-removalists-adelaide': {
    primaryKeyword: 'office removalists Adelaide',
    secondaryKeywords: ['commercial movers Adelaide', 'office movers Adelaide', 'business relocation planning'],
    searchIntent: 'commercial relocation and downtime control',
    uniqueAngle: 'keeps office quoting tied to dock access, IT equipment, files, restart order, and manual review',
    conversionCTA: 'Plan an office relocation',
  },
  'services/furniture-bulky-item-removalists-adelaide': {
    primaryKeyword: 'furniture and bulky item removalists Adelaide',
    secondaryKeywords: ['bulky item movers Adelaide', 'single item removals Adelaide', 'careful furniture moving'],
    searchIntent: 'bulky item handling and protection',
    uniqueAngle: 'focuses on item size, access path, wrapping, and placement rather than a generic move template',
    conversionCTA: 'Request bulky item handling',
  },
  'services/interstate-removalists-adelaide': {
    primaryKeyword: 'interstate removalists Adelaide',
    secondaryKeywords: ['interstate movers Adelaide', 'long distance removals Adelaide', 'fixed route moving'],
    searchIntent: 'route planning and long-distance logistics',
    uniqueAngle: 'ties packing, inventory, route timing, destination access, and handover risk into one moving estimate review',
    conversionCTA: 'Plan the interstate route',
  },
  'services/piano-movers-adelaide': {
    primaryKeyword: 'piano movers Adelaide',
    secondaryKeywords: ['piano transport Adelaide', 'upright piano moving Adelaide', 'piano removalists Adelaide'],
    searchIntent: 'upright piano transport and route-to-room access planning',
    uniqueAngle: 'focuses on access paths, stairways, weight distribution, and the handling requirements of the instrument',
    conversionCTA: 'Request a piano moving quote',
  },
};

export const zqServiceHighlights = {
  'furniture-removals-adelaide': [
    'Furniture-first quotes based on item size and access',
    'Useful for single items, bulky pieces, and delicate finishes',
    'Connects naturally to packing, house, apartment, and suburb pages',
  ],
  'apartment-removals-adelaide': [
    'Lift, stair, corridor, and loading-zone details reviewed early',
    'Useful for CBD, Glenelg, Mawson Lakes, Norwood, and shared-entry moves',
    'Built for access planning without inventing building claims',
  ],
  'local-removalists-adelaide': [
    'Adelaide suburb-to-suburb routes scoped before booking',
    'Useful for homes, units, apartments, furniture, and smaller office moves',
    'Short-distance jobs still include access and inventory review',
  ],
  'moving-company-adelaide': [
    'Provider comparison framed around practical move details',
    'Useful when the service type is not yet fully decided',
    'Connects house, furniture, apartment, office, packing, and quote paths',
  ],
  'services/adelaide-cbd-apartment-removalists': [
    'Lift bookings, loading zones, and city parking need to be reviewed first',
    'Useful for apartment, high-rise, commercial, fragile item, and interstate moving',
    'Built for manual quote review before a CBD move is approved',
  ],
  'office-removalists-adelaide': [
    'Downtime control is part of the move brief',
    'Useful for desks, monitors, files, and staged office resets',
    'Connected to CBD and commercial access planning content',
  ],
  'services/furniture-bulky-item-removalists-adelaide': [
    'Bulky item size and access path determine the handling plan',
    'Useful for sofas, beds, wardrobes, whitegoods, and fragile pieces',
    'Built to support house, apartment, office, and interstate moves',
  ],
  'services/interstate-removalists-adelaide': [
    'Route timing and handover windows matter on both ends of the move',
    'Useful for long-distance moves that need packing and destination access review',
    'Confirm interstate costs and timing before moving day',
  ],
  'services/adelaide-cbd-apartment-removalists': [
    'Lift bookings, loading zones, and city parking need to be reviewed first',
    'Useful for apartment, high-rise, commercial, fragile item, and interstate moving',
    'Built for manual quote review before a CBD move is approved',
  ],
  'office-removalists-adelaide': [
    'Downtime control is part of the move brief',
    'Useful for desks, monitors, files, and staged office resets',
    'Connected to CBD and commercial access planning content',
  ],
  'services/furniture-bulky-item-removalists-adelaide': [
    'Bulky item size and access path determine the handling plan',
    'Useful for sofas, beds, wardrobes, whitegoods, and fragile pieces',
    'Built to support house, apartment, office, and interstate moves',
  ],
  'services/interstate-removalists-adelaide': [
    'Route timing and handover windows matter on both ends of the move',
    'Useful for long-distance moves that need packing and destination access review',
    'Confirm interstate costs and timing before moving day',
  ],
  'services/piano-movers-adelaide': [
    'Instrument and access reviewed before booking',
    'Useful for upright pianos, digital pianos, and organs',
    'Built for manual access path and stair count review before quoting',
  ],
};

export const zqServiceFactorCards = {
  'furniture-removals-adelaide': [
    {
      title: 'Item profile',
      copy: 'Size, weight, fragility, finish, and whether the item disassembles all affect how furniture should be moved.',
    },
    {
      title: 'Access path',
      copy: 'Stairs, lifts, tight turns, long carries, parking, and destination placement can matter more than the suburb distance.',
    },
    {
      title: 'Protection scope',
      copy: 'Wrapping, edge protection, blankets, and load order should be discussed before fragile or awkward pieces are handled.',
    },
  ],
  'apartment-removals-adelaide': [
    {
      title: 'Building rules',
      copy: 'Lift windows, loading docks, strata rules, concierge instructions, and move-time restrictions shape the schedule.',
    },
    {
      title: 'Shared access',
      copy: 'Corridors, stairs, foyers, visitor bays, and loading zones need a practical sequence so the move does not stall.',
    },
    {
      title: 'Furniture flow',
      copy: 'Bulky items should be measured and staged against the building layout before the truck is loaded.',
    },
  ],
  'local-removalists-adelaide': [
    {
      title: 'Route and timing',
      copy: 'Suburb-to-suburb timing can shift around school traffic, shopping strips, narrow streets, coastal access, or CBD edges.',
    },
    {
      title: 'Property type',
      copy: 'A unit, townhouse, family home, apartment, or office can each need a different crew and load plan.',
    },
    {
      title: 'Inventory clarity',
      copy: 'Large furniture, whitegoods, garage items, fragile pieces, and packing needs should be listed before quote approval.',
    },
  ],
  'moving-company-adelaide': [
    {
      title: 'Moving requirements',
      copy: 'The best moving company page should help customers choose house, furniture, apartment, office, packing, or interstate support.',
    },
    {
      title: 'Quote quality',
      copy: 'A strong quote depends on route, access, inventory, timing, parking, packing, and heavy-item notes.',
    },
    {
      title: 'Handling standard',
      copy: 'Careful handling comes from planning the load order, access path, protection needs, and placement before move day.',
    },
  ],
  'services/adelaide-cbd-apartment-removalists': [
    {
      title: 'City access',
      copy: 'Lift bookings, loading zones, parking pressure, and building rules need to be reviewed before the quote is approved.',
    },
    {
      title: 'Manual review',
      copy: 'A manual quote review keeps the CBD brief honest when apartment access or mixed-use conditions change the plan.',
    },
    {
      title: 'Broader fit',
      copy: 'Useful when the same city address also involves offices, fragile items, or an interstate route leaving Adelaide.',
    },
  ],
  'office-removalists-adelaide': [
    {
      title: 'Downtime control',
      copy: 'The quote should be shaped around business restart timing, not just the amount of furniture on site.',
    },
    {
      title: 'IT and files',
      copy: 'Workstations, monitors, documents, and archives need a clear handling sequence before move day.',
    },
    {
      title: 'Pricing details',
      copy: 'Manual review helps avoid hourly surprises when dock access, lifts, or after-hours timing affect the job.',
    },
  ],
  'services/furniture-bulky-item-removalists-adelaide': [
    {
      title: 'Item profile',
      copy: 'Size, weight, finish, and disassembly needs change how a bulky item should be moved and wrapped.',
    },
    {
      title: 'Access path',
      copy: 'Stairs, lifts, parking, long carries, and tight turns matter more than the suburb distance itself.',
    },
    {
      title: 'Protection scope',
      copy: 'Wrapping, edge protection, and load order should be agreed before fragile or awkward pieces are handled.',
    },
  ],
  'services/interstate-removalists-adelaide': [
    {
      title: 'Route detail',
      copy: 'Pickup and delivery addresses, travel timing, and destination access all affect the route-based quote.',
    },
    {
      title: 'Packing scope',
      copy: 'Long-distance moves need stronger labelling, wrapping, and load sequencing than most local jobs.',
    },
    {
      title: 'Both ends matter',
      copy: 'The origin and destination both need to be reviewed before interstate pricing can be confirmed.',
    },
  ],
  'homepage': [
    {
      title: 'Transparent Pricing',
      copy: 'ZQ Removals builds quotes from inventory, access, route, and timing to eliminate hourly surprises for Adelaide families.',
    },
    {
      title: 'Careful Handling',
      copy: 'Protective wrapping, blankets, and access requirements can be included in the move brief for fragile pieces and difficult access points.',
    },
    {
      title: 'Local Authority',
      copy: 'Based in Andrews Farm, we cover all Adelaide suburbs from Gawler to Sellicks Beach with deep local route knowledge.',
    },
  ],
  'services/adelaide-cbd-apartment-removalists': [
    {
      title: 'City access',
      copy: 'Lift bookings, loading zones, parking pressure, and building rules need to be reviewed before the quote is approved.',
    },
    {
      title: 'Manual review',
      copy: 'A manual quote review keeps the CBD brief honest when apartment access or mixed-use conditions change the plan.',
    },
    {
      title: 'Broader fit',
      copy: 'Useful when the same city address also involves offices, fragile items, or an interstate route leaving Adelaide.',
    },
  ],
  'office-removalists-adelaide': [
    {
      title: 'Downtime control',
      copy: 'The quote should be shaped around business restart timing, not just the amount of furniture on site.',
    },
    {
      title: 'IT and files',
      copy: 'Workstations, monitors, documents, and archives need a clear handling sequence before move day.',
    },
    {
      title: 'Pricing details',
      copy: 'Manual review helps avoid hourly surprises when dock access, lifts, or after-hours timing affect the job.',
    },
  ],
  'services/furniture-bulky-item-removalists-adelaide': [
    {
      title: 'Item profile',
      copy: 'Size, weight, finish, and disassembly needs change how a bulky item should be moved and wrapped.',
    },
    {
      title: 'Access path',
      copy: 'Stairs, lifts, parking, long carries, and tight turns matter more than the suburb distance itself.',
    },
    {
      title: 'Protection scope',
      copy: 'Wrapping, edge protection, and load order should be agreed before fragile or awkward pieces are handled.',
    },
  ],
  'services/interstate-removalists-adelaide': [
    {
      title: 'Route detail',
      copy: 'Pickup and delivery addresses, travel timing, and destination access all affect the route-based quote.',
    },
    {
      title: 'Packing scope',
      copy: 'Long-distance moves need stronger labelling, wrapping, and load sequencing than most local jobs.',
    },
    {
      title: 'Both ends matter',
      copy: 'The origin and destination both need to be reviewed before interstate pricing can be confirmed.',
    },
  ],
  'services/piano-movers-adelaide': [
    {
      title: 'Access constraints',
      copy: 'Stairs, steps, grass, gravel, and narrow turns are the biggest factors in a safe piano move.',
    },
    {
      title: 'Instrument details',
      copy: 'Provide the piano type, dimensions and access photos so the team can assess the handling requirements before accepting the booking.',
    },
    {
      title: 'Case-by-case quote',
      copy: `Piano moves are quoted case by case from your photos and details: the ${pianoQuoteFactors}. There is no fixed piano price.`,
    },
  ],
};

export const zqServiceAeoProfiles = {
  'furniture-removals-adelaide': {
    question: 'What should you confirm before booking furniture removals in Adelaide?',
    answer:
      'Confirm the item list, size, disassembly needs, pickup and delivery access, stairs or lifts, parking, wrapping requirements, and destination placement before accepting the quote.',
  },
  'apartment-removals-adelaide': {
    question: 'What makes apartment removals in Adelaide different?',
    answer:
      'Apartment removals are shaped by service-lift bookings, loading zones, strata or building rules, stairs, corridors, shared entries, and how bulky furniture moves through the building.',
  },
  'local-removalists-adelaide': {
    question: 'What details help local Adelaide removalists quote accurately?',
    answer:
      'Local Adelaide removalists need both suburbs, property types, access notes, parking, stairs or lifts, item list, date preference, and any packing or heavy-item requirements.',
  },
  'moving-company-adelaide': {
    question: 'How should you compare a moving company in Adelaide?',
    answer:
      'Compare providers by quote clarity, access planning, handling standards, relevant service pages, communication, and whether the quote reflects the real move brief.',
  },
  'services/adelaide-cbd-apartment-removalists': {
    question: 'What matters most for Adelaide CBD apartment removals?',
    answer:
      'Lift bookings, loading zones, parking pressure, building rules, stair or corridor access, and whether the move also touches office or mixed-use spaces all affect the quote.',
  },
  'office-removalists-adelaide': {
    question: 'How should Adelaide office removals be quoted?',
    answer:
      'Office removals should be quoted around downtime control, access, IT equipment, files, and the restart order so the move supports the business rather than disrupting it.',
  },
  'services/furniture-bulky-item-removalists-adelaide': {
    question: 'What should you confirm before booking a bulky item move?',
    answer:
      'Confirm the item size, weight, finish, disassembly needs, access path, stairs or lifts, parking, and whether wrapping or edge protection is required.',
  },
  'services/interstate-removalists-adelaide': {
    question: 'What details make interstate removals from Adelaide more accurate?',
    answer:
      'Pickup and delivery addresses, access notes, parking, inventory volume, packing scope, and handover timing at both ends make interstate quoting more reliable.',
  },
  'services/piano-movers-adelaide': {
    question: 'How should upright piano removals be planned in Adelaide?',
    answer:
      'Plan piano moves by measuring all doors, stairs, and tight turns along the path. Provide photos of the piano and the steps, the instrument dimensions and approximate weight, and request an assessment; each piano move is reviewed case by case before it can be accepted.',
  },
  'homepage': {
    question: 'What are the published ZQ Removals Adelaide moving rates?',
    answer:
      `${movingRates.summary} ${movingRates.minimumTotalCopy} Total cost depends on the time required and the agreed move details.`,
  },
};

const zqConsolidatedServiceAliases = new Set([
  'furniture-removals-adelaide',
  'services/interstate-removalists-adelaide',
  // Second-pass GSC consolidation (manifest-route-conflict + pr55-conflict):
  // near-duplicate / legacy /services/ namespace pages folded into the
  // surviving canonical hub. 301s live in vercel.json + zq-redirects-verified.json.
  'office-removalists-adelaide',
  'local-removalists-adelaide',
  'services/local-removals-adelaide',
  'services/adelaide-cbd-apartment-removalists',
  'apartment-removals-adelaide',
  'services/furniture-bulky-item-removalists-adelaide',
]);

export const zqServiceSitemapOutputs = zqServicePages
  .filter(({ slug }) => !zqConsolidatedServiceAliases.has(slug))
  .map(({ slug }) => `${slug}/index.html`);
