// The four carriers on the map: their colors, trucks, official pages and own services. Speeds and counts come from each company's pages, December 2026.
export const CARRIERS = {
  USPS: { name: 'USPS', color: '#12356f', ink: '#ffffff', van: 'LLV', semi: 'SEMI', sample: '9400 1000 0000 0000 0000 00',
    page: n => 'https://tools.usps.com/go/TrackConfirmAction?tLabels=' + n, how: 'choose “See All Tracking History”' },
  UPS: { name: 'UPS', color: '#4a2c17', ink: '#ffc22e', van: 'UPSV', semi: 'UPSS', sample: '1Z 999 AA1 01 2345 6784',
    page: n => 'https://www.ups.com/track?tracknum=' + n, how: 'choose “View Details”',
    speeds: [['UPS Next Day Air', 1, 1, 'The next business day. The Early service comes from 8 AM.'], ['UPS 2nd Day Air', 2, 2, 'Two business days, by the end of the day.'], ['UPS 3 Day Select', 3, 3, 'Three business days, in the 48 connected states.'], ['UPS Ground', 1, 5, 'The everyday way to send a package.']],
    tools: [['Track a package', 'https://www.ups.com/track', 'The official status of any UPS number'], ['UPS My Choice', 'https://www.ups.com/mychoice', 'Alerts and delivery times for your address'], ['Find a UPS location', 'https://locations.ups.com/', 'Stores, drop boxes and pickup points'], ['Compare services', 'https://www.ups.com/us/en/support/shipping-support/shipping-services/domestic', 'Every way UPS sends a package in the US']],
    phone: ['1-800-PICK-UPS', '1-800-742-5877'], facts: [['20.8 million', 'packages a day in 2025'], ['5.2 billion', 'packages in 2025'], ['125,000', 'vehicles, roughly'], ['19,000+', 'run on alternative fuel or newer technology']], from: 'From UPS’s 2026 fact sheet and investor page.' },
  FedEx: { name: 'FedEx', color: '#4d148c', ink: '#ffffff', van: 'FDXV', semi: 'FDXS', sample: '1234 5678 9012',
    page: n => 'https://www.fedex.com/fedextrack/?trknbr=' + n, how: 'choose “View travel history”',
    speeds: [['FedEx overnight services', 1, 1, 'The next business day.'], ['FedEx 2Day', 2, 2, 'Two business days, by 5 PM to most addresses.'], ['FedEx Express Saver', 3, 3, 'Three business days.'], ['FedEx Ground and Home Delivery', 1, 5, 'Home Delivery runs seven days a week in most places.']],
    tools: [['Track a package', 'https://www.fedex.com/fedextrack/', 'The official status of any FedEx number'], ['FedEx Delivery Manager', 'https://www.fedex.com/en-us/delivery-manager.html', 'Choose when and where a package comes, free'], ['Find a FedEx location', 'https://local.fedex.com/', 'Offices, ship centers and drop boxes'], ['Ground shipping', 'https://www.fedex.com/en-us/shipping/ground.html', 'How FedEx Ground works']],
    phone: ['1-800-GO-FEDEX', '1-800-463-3339'], facts: [['17 million', 'packages a day'], ['175,000+', 'vehicles'], ['697', 'aircraft'], ['220+', 'countries and territories']], from: 'From FedEx’s company structure page.' },
  Amazon: { name: 'Amazon', color: '#26394a', ink: '#ffffff', van: 'AMZV', semi: 'AMZS', sample: 'TBA 000 000 000 000',
    page: n => 'https://track.amazon.com/tracking/' + n, how: 'open the list of updates. If that page can’t find it, use Your Orders and sign in',
    speeds: [['Same-Day', 1, 1, 'Later today, on some items in some places.', 'today'], ['One-Day', 1, 1, 'Tomorrow, on many items for Prime members.'], ['Two-Day', 2, 2, 'The usual Prime speed.']],
    tools: [['Your Orders', 'https://www.amazon.com/gp/css/order-history', 'Everything you bought, with a live map on delivery day'], ['Track a TBA number', 'https://track.amazon.com/', 'Without signing in'], ['Returns', 'https://www.amazon.com/returns', 'Start one, or check a refund'], ['Customer service', 'https://www.amazon.com/help', 'Chat, or ask for a call']],
    facts: [['40,000+', 'electric Rivian vans'], ['100,000', 'planned by 2030'], ['1 billion+', 'miles driven by those vans'], ['10 stops', 'away is when the app can alert you']], from: 'From Amazon and Rivian, as reported in 2026.' },
};
export const byName = Object.keys(CARRIERS);
