'use strict';
window.BeachStayRateConfig = {
  minimumNights: 3,
  cleaningFee: 120,
  bookingFeePerNight: 25,
  bookingFeeCap: 350,
  taxRate: 0.13,
  seasons: [
    {id: 'winter', label: 'Winter Nightly', start: '11-01', end: '03-14', nightly: 155},
    {id: 'spring', label: 'Spring & Spring Break', start: '03-15', end: '05-22', nightly: 259},
    {id: 'peak', label: 'Peak Summer', start: '05-23', end: '07-31', nightly: 379},
    {id: 'fall', label: 'Late Summer & Fall', start: '08-01', end: '10-31', nightly: 235}
  ],
  snowbird: {
    label: 'Winter Snowbird Monthly',
    start: '11-01',
    end: '03-15',
    minimumNights: 28,
    monthly: 2050,
    longStayNights: 56,
    longStayMonthly: 1950,
    monthNights: 30
  },
  winterGetaway: {
    id: 'winter-getaway',
    label: 'Winter Beach Getaway',
    arrival: '2027-01-01',
    departure: '2027-01-31',
    price: 1400,
    dateLabel: 'Jan 1 – Jan 31, 2027',
    note: 'Winter Beach Getaway special, January 1–31, 2027, $1,400.'
  }
};
