// City|Country|IANA zone. Search also falls back to every IANA zone the browser knows.
const RAW = `Canberra|Australia|Australia/Sydney
Sydney|Australia|Australia/Sydney
Melbourne|Australia|Australia/Melbourne
Brisbane|Australia|Australia/Brisbane
Gold Coast|Australia|Australia/Brisbane
Perth|Australia|Australia/Perth
Adelaide|Australia|Australia/Adelaide
Hobart|Australia|Australia/Hobart
Darwin|Australia|Australia/Darwin
Cairns|Australia|Australia/Brisbane
Newcastle|Australia|Australia/Sydney
Wollongong|Australia|Australia/Sydney
Auckland|New Zealand|Pacific/Auckland
Wellington|New Zealand|Pacific/Auckland
Christchurch|New Zealand|Pacific/Auckland
Queenstown|New Zealand|Pacific/Auckland
Suva|Fiji|Pacific/Fiji
Nuku'alofa|Tonga|Pacific/Tongatapu
Apia|Samoa|Pacific/Apia
Port Moresby|Papua New Guinea|Pacific/Port_Moresby
Nouméa|New Caledonia|Pacific/Noumea
Honolulu|USA (Hawaii)|Pacific/Honolulu
Guam|Guam|Pacific/Guam
Tokyo|Japan|Asia/Tokyo
Osaka|Japan|Asia/Tokyo
Kyoto|Japan|Asia/Tokyo
Sapporo|Japan|Asia/Tokyo
Seoul|South Korea|Asia/Seoul
Busan|South Korea|Asia/Seoul
Beijing|China|Asia/Shanghai
Shanghai|China|Asia/Shanghai
Shenzhen|China|Asia/Shanghai
Guangzhou|China|Asia/Shanghai
Chengdu|China|Asia/Shanghai
Hong Kong|Hong Kong|Asia/Hong_Kong
Macau|Macau|Asia/Macau
Taipei|Taiwan|Asia/Taipei
Manila|Philippines|Asia/Manila
Cebu|Philippines|Asia/Manila
Singapore|Singapore|Asia/Singapore
Kuala Lumpur|Malaysia|Asia/Kuala_Lumpur
Penang|Malaysia|Asia/Kuala_Lumpur
Jakarta|Indonesia|Asia/Jakarta
Bali (Denpasar)|Indonesia|Asia/Makassar
Bangkok|Thailand|Asia/Bangkok
Chiang Mai|Thailand|Asia/Bangkok
Phuket|Thailand|Asia/Bangkok
Hanoi|Vietnam|Asia/Bangkok
Ho Chi Minh City|Vietnam|Asia/Ho_Chi_Minh
Phnom Penh|Cambodia|Asia/Phnom_Penh
Vientiane|Laos|Asia/Vientiane
Yangon|Myanmar|Asia/Yangon
Dhaka|Bangladesh|Asia/Dhaka
Kathmandu|Nepal|Asia/Kathmandu
Thimphu|Bhutan|Asia/Thimphu
Colombo|Sri Lanka|Asia/Colombo
Malé|Maldives|Indian/Maldives
Mumbai|India|Asia/Kolkata
Delhi|India|Asia/Kolkata
Bengaluru|India|Asia/Kolkata
Chennai|India|Asia/Kolkata
Kolkata|India|Asia/Kolkata
Hyderabad|India|Asia/Kolkata
Pune|India|Asia/Kolkata
Goa|India|Asia/Kolkata
Karachi|Pakistan|Asia/Karachi
Lahore|Pakistan|Asia/Karachi
Islamabad|Pakistan|Asia/Karachi
Kabul|Afghanistan|Asia/Kabul
Tashkent|Uzbekistan|Asia/Tashkent
Almaty|Kazakhstan|Asia/Almaty
Astana|Kazakhstan|Asia/Almaty
Bishkek|Kyrgyzstan|Asia/Bishkek
Ulaanbaatar|Mongolia|Asia/Ulaanbaatar
Dubai|UAE|Asia/Dubai
Abu Dhabi|UAE|Asia/Dubai
Muscat|Oman|Asia/Muscat
Doha|Qatar|Asia/Qatar
Manama|Bahrain|Asia/Bahrain
Kuwait City|Kuwait|Asia/Kuwait
Riyadh|Saudi Arabia|Asia/Riyadh
Jeddah|Saudi Arabia|Asia/Riyadh
Tehran|Iran|Asia/Tehran
Baghdad|Iraq|Asia/Baghdad
Amman|Jordan|Asia/Amman
Beirut|Lebanon|Asia/Beirut
Damascus|Syria|Asia/Damascus
Jerusalem|Israel|Asia/Jerusalem
Tel Aviv|Israel|Asia/Jerusalem
Baku|Azerbaijan|Asia/Baku
Tbilisi|Georgia|Asia/Tbilisi
Yerevan|Armenia|Asia/Yerevan
Istanbul|Turkey|Europe/Istanbul
Ankara|Turkey|Europe/Istanbul
Nicosia|Cyprus|Asia/Nicosia
Cairo|Egypt|Africa/Cairo
Nairobi|Kenya|Africa/Nairobi
Addis Ababa|Ethiopia|Africa/Addis_Ababa
Kampala|Uganda|Africa/Kampala
Dar es Salaam|Tanzania|Africa/Dar_es_Salaam
Kigali|Rwanda|Africa/Kigali
Johannesburg|South Africa|Africa/Johannesburg
Cape Town|South Africa|Africa/Johannesburg
Durban|South Africa|Africa/Johannesburg
Harare|Zimbabwe|Africa/Harare
Lusaka|Zambia|Africa/Lusaka
Gaborone|Botswana|Africa/Gaborone
Windhoek|Namibia|Africa/Windhoek
Maputo|Mozambique|Africa/Maputo
Antananarivo|Madagascar|Indian/Antananarivo
Port Louis|Mauritius|Indian/Mauritius
Lagos|Nigeria|Africa/Lagos
Abuja|Nigeria|Africa/Lagos
Accra|Ghana|Africa/Accra
Dakar|Senegal|Africa/Dakar
Abidjan|Côte d'Ivoire|Africa/Abidjan
Casablanca|Morocco|Africa/Casablanca
Marrakesh|Morocco|Africa/Casablanca
Tunis|Tunisia|Africa/Tunis
Algiers|Algeria|Africa/Algiers
Kinshasa|DR Congo|Africa/Kinshasa
Luanda|Angola|Africa/Luanda
Khartoum|Sudan|Africa/Khartoum
London|United Kingdom|Europe/London
Manchester|United Kingdom|Europe/London
Birmingham|United Kingdom|Europe/London
Liverpool|United Kingdom|Europe/London
Leeds|United Kingdom|Europe/London
Bristol|United Kingdom|Europe/London
Edinburgh|United Kingdom|Europe/London
Glasgow|United Kingdom|Europe/London
Cardiff|United Kingdom|Europe/London
Belfast|United Kingdom|Europe/London
Dublin|Ireland|Europe/Dublin
Cork|Ireland|Europe/Dublin
Lisbon|Portugal|Europe/Lisbon
Porto|Portugal|Europe/Lisbon
Madrid|Spain|Europe/Madrid
Barcelona|Spain|Europe/Madrid
Valencia|Spain|Europe/Madrid
Seville|Spain|Europe/Madrid
Canary Islands|Spain|Atlantic/Canary
Paris|France|Europe/Paris
Lyon|France|Europe/Paris
Marseille|France|Europe/Paris
Nice|France|Europe/Paris
Brussels|Belgium|Europe/Brussels
Amsterdam|Netherlands|Europe/Amsterdam
Rotterdam|Netherlands|Europe/Amsterdam
Luxembourg|Luxembourg|Europe/Luxembourg
Berlin|Germany|Europe/Berlin
Munich|Germany|Europe/Berlin
Hamburg|Germany|Europe/Berlin
Frankfurt|Germany|Europe/Berlin
Cologne|Germany|Europe/Berlin
Zurich|Switzerland|Europe/Zurich
Geneva|Switzerland|Europe/Zurich
Vienna|Austria|Europe/Vienna
Rome|Italy|Europe/Rome
Milan|Italy|Europe/Rome
Naples|Italy|Europe/Rome
Florence|Italy|Europe/Rome
Venice|Italy|Europe/Rome
Valletta|Malta|Europe/Malta
Copenhagen|Denmark|Europe/Copenhagen
Oslo|Norway|Europe/Oslo
Stockholm|Sweden|Europe/Stockholm
Gothenburg|Sweden|Europe/Stockholm
Helsinki|Finland|Europe/Helsinki
Reykjavík|Iceland|Atlantic/Reykjavik
Tallinn|Estonia|Europe/Tallinn
Riga|Latvia|Europe/Riga
Vilnius|Lithuania|Europe/Vilnius
Warsaw|Poland|Europe/Warsaw
Kraków|Poland|Europe/Warsaw
Prague|Czechia|Europe/Prague
Bratislava|Slovakia|Europe/Bratislava
Budapest|Hungary|Europe/Budapest
Ljubljana|Slovenia|Europe/Ljubljana
Zagreb|Croatia|Europe/Zagreb
Split|Croatia|Europe/Zagreb
Belgrade|Serbia|Europe/Belgrade
Sarajevo|Bosnia and Herzegovina|Europe/Sarajevo
Skopje|North Macedonia|Europe/Skopje
Tirana|Albania|Europe/Tirane
Athens|Greece|Europe/Athens
Thessaloniki|Greece|Europe/Athens
Sofia|Bulgaria|Europe/Sofia
Bucharest|Romania|Europe/Bucharest
Chișinău|Moldova|Europe/Chisinau
Kyiv|Ukraine|Europe/Kyiv
Lviv|Ukraine|Europe/Kyiv
Minsk|Belarus|Europe/Minsk
Moscow|Russia|Europe/Moscow
Saint Petersburg|Russia|Europe/Moscow
Novosibirsk|Russia|Asia/Novosibirsk
Vladivostok|Russia|Asia/Vladivostok
New York|USA|America/New_York
Boston|USA|America/New_York
Washington DC|USA|America/New_York
Philadelphia|USA|America/New_York
Miami|USA|America/New_York
Orlando|USA|America/New_York
Atlanta|USA|America/New_York
Charlotte|USA|America/New_York
Detroit|USA|America/Detroit
Pittsburgh|USA|America/New_York
Cleveland|USA|America/New_York
Indianapolis|USA|America/Indiana/Indianapolis
Chicago|USA|America/Chicago
Houston|USA|America/Chicago
Dallas|USA|America/Chicago
Austin|USA|America/Chicago
San Antonio|USA|America/Chicago
Nashville|USA|America/Chicago
New Orleans|USA|America/Chicago
Minneapolis|USA|America/Chicago
St. Louis|USA|America/Chicago
Kansas City|USA|America/Chicago
Milwaukee|USA|America/Chicago
Denver|USA|America/Denver
Salt Lake City|USA|America/Denver
Albuquerque|USA|America/Denver
Boise|USA|America/Boise
Phoenix|USA|America/Phoenix
Las Vegas|USA|America/Los_Angeles
Los Angeles|USA|America/Los_Angeles
San Francisco|USA|America/Los_Angeles
San Diego|USA|America/Los_Angeles
San Jose|USA|America/Los_Angeles
Sacramento|USA|America/Los_Angeles
Seattle|USA|America/Los_Angeles
Portland|USA|America/Los_Angeles
Anchorage|USA (Alaska)|America/Anchorage
Toronto|Canada|America/Toronto
Ottawa|Canada|America/Toronto
Montreal|Canada|America/Toronto
Quebec City|Canada|America/Toronto
Halifax|Canada|America/Halifax
St. John's|Canada|America/St_Johns
Winnipeg|Canada|America/Winnipeg
Regina|Canada|America/Regina
Calgary|Canada|America/Edmonton
Edmonton|Canada|America/Edmonton
Vancouver|Canada|America/Vancouver
Victoria|Canada|America/Vancouver
Whitehorse|Canada|America/Whitehorse
Mexico City|Mexico|America/Mexico_City
Guadalajara|Mexico|America/Mexico_City
Monterrey|Mexico|America/Monterrey
Cancún|Mexico|America/Cancun
Tijuana|Mexico|America/Tijuana
Guatemala City|Guatemala|America/Guatemala
San Salvador|El Salvador|America/El_Salvador
Tegucigalpa|Honduras|America/Tegucigalpa
Managua|Nicaragua|America/Managua
San José|Costa Rica|America/Costa_Rica
Panama City|Panama|America/Panama
Havana|Cuba|America/Havana
Kingston|Jamaica|America/Jamaica
Santo Domingo|Dominican Republic|America/Santo_Domingo
San Juan|Puerto Rico|America/Puerto_Rico
Port of Spain|Trinidad and Tobago|America/Port_of_Spain
Nassau|Bahamas|America/Nassau
Bridgetown|Barbados|America/Barbados
Bogotá|Colombia|America/Bogota
Medellín|Colombia|America/Bogota
Caracas|Venezuela|America/Caracas
Quito|Ecuador|America/Guayaquil
Lima|Peru|America/Lima
La Paz|Bolivia|America/La_Paz
Santiago|Chile|America/Santiago
Buenos Aires|Argentina|America/Argentina/Buenos_Aires
Córdoba|Argentina|America/Argentina/Cordoba
Montevideo|Uruguay|America/Montevideo
Asunción|Paraguay|America/Asuncion
São Paulo|Brazil|America/Sao_Paulo
Rio de Janeiro|Brazil|America/Sao_Paulo
Brasília|Brazil|America/Sao_Paulo
Salvador|Brazil|America/Bahia
Recife|Brazil|America/Recife
Manaus|Brazil|America/Manaus
Fortaleza|Brazil|America/Fortaleza
Nuuk|Greenland|America/Nuuk
Azores|Portugal|Atlantic/Azores
Bermuda|Bermuda|Atlantic/Bermuda`;

export interface City {
  name: string;
  region?: string;
  country: string;
  timeZone: string;
  pop?: number;
}

export const CITIES: City[] = RAW.split('\n').map((line) => {
  const [name, country, timeZone] = line.split('|');
  return { name, country, timeZone };
});
