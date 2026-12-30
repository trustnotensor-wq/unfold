import type {Candidate} from '@/tools/qualification/rules'

// Approved test inputs only. The public service cannot import this module.
export const candidates:Record<string,Candidate>={
  journals:{
    url:'https://docs.google.com/spreadsheets/d/183mRBRqs2jOyP0qZWXN8dUd02D4vL0Mov_kgYF8HORM/edit?gid=0',
    reference:'https://docs.google.com/spreadsheets/d/183mRBRqs2jOyP0qZWXN8dUd02D4vL0Mov_kgYF8HORM/htmlview/sheet?headers=true&gid=0',
    permission:'The DOAJ historical change log is public journal metadata under CC0. Source https://doaj.org/terms/#metadata . Use the Added tab as an archive, never as current journal status.',
    facts:['A change log showing journals added to DOAJ','Lychnos','2004-4852','10-May-2023',
      'Revista Internacional de Ciências','2316-7041','18-Nov-2014','Revista Digital de Derecho Administrativo',
      '2145-2946','1981-9900','GEOmedia','2283-5687','7-June-2013'],
    frames:true, worksheet:{rows:17898}
  },
  pib:{
    url:'https://www.pib.gov.in/Pressreleaseshare.aspx?PRID=2098353&lang=2&reg=3',
    reference:'https://www.pib.gov.in/Pressreleaseshare.aspx?PRID=2098353&lang=2&reg=3',
    permission:'Individual public Ministry of Finance release, Government of India via PIB. Attribute to PIB. No bulk grant assumed.',
    facts:['01 FEB 2025','HIGHLIGHTS OF UNION BUDGET 2025-26','50.65 lakh crore','quarterly statements instead of a monthly statement'],frames:false
  },
  debt:{
    url:'https://fiscaldata.treasury.gov/datasets/debt-to-the-penny/debt-to-the-penny',
    reference:'https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v2/accounting/od/debt_to_penny?filter=record_date:eq:2026-12-28',
    permission:'US Treasury public Fiscal Data API. Snapshot of 2026-12-28. Recheck the preview date and currency formatting before using.',
    facts:['Debt to the Penny','12/28/2026','33,104,015,488,890.32','7,809,899,474,028.65','40,913,914,962,918.97'],frames:false
  },
  archive:{
    url:'https://archive.org/details/annualreportofse1898ustr/page/n10/mode/1up',
    reference:'https://iiif.archive.org/iiif/3/annotations/annualreportofse1898ustr/annualreportofse1898ustr_djvu.xml/11.json',
    permission:'Internet Archive public domain US Treasury report (1898), scan n10, printed V. Official IIIF annotations.',
    facts:['net disbursements','March 4, 1789','Deposits in national banks','fiscal year 1898, as shown by warrants issued'],frames:true
  },
  register:{
    url:'https://www.govinfo.gov/app/details/FR-2025-01-03/2024-31577',
    reference:'https://www.govinfo.gov/metadata/granule/FR-2025-01-03/2024-31577/mods.xml',
    permission:'Government Publishing Office public Federal Register metadata',
    facts:['Regulation BTR','January 3, 2025','Securities and Exchange Commission','typographical error'],frames:false
  },
  vat:{
    url:'https://www.gov.uk/vat-rates',
    reference:'https://www.gov.uk/api/content/vat-rates',
    permission:'GOV.UK Open Government Licence v3.0, UK Crown copyright',
    facts:['VAT rates','Standard rate','20%','4 January 2011'],frames:false
  },
  treasury:{
    url:'https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?field_tdr_date_value_month=202501&type=daily_treasury_yield_curve',
    reference:'https://home.treasury.gov/resource-center/data-chart-center/interest-rates/pages/xml?data=daily_treasury_yield_curve&field_tdr_date_value_month=202501',
    permission:'US Treasury public daily rates, https://home.treasury.gov/treasury-daily-interest-rate-xml-feed',
    facts:['Daily Treasury Rates','01/02/2025','4.57','01/31/2025','4.83'],frames:false
  },
  budget:{
    url:'https://www.gov.uk/government/publications/autumn-budget-2024/autumn-budget-2024-html',
    reference:'https://www.gov.uk/api/content/government/publications/autumn-budget-2024/autumn-budget-2024-html',
    permission:'GOV.UK Open Government Licence v3.0, UK Crown copyright',
    facts:['Autumn Budget 2024','30 October 2024','978-1-5286-5212-4','developments in the gilt market in-year'],frames:false
  }
}
