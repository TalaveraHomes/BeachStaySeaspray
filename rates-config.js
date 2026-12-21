'use strict';
window.BeachStayRateConfig = {
  minimumNights: 3,
  cleaningFee: 120,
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
  welcomeCredit: {
    shortStayMinNights: 3,
    shortStayMaxNights: 4,
    shortStayAmount: 75,
    longStayMinNights: 5,
    longStayAmount: 150
  }
};
