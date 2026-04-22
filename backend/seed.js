// ============================================
// seed.js — Test Data Seeder (~50 Records)
// ============================================
// Run AFTER setup.js to add demo data.
//   cd backend
//   node seed.js
// ============================================

const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
require('dotenv').config();

async function seed() {
  console.log('\n🌱 Seeding test data...\n');

  let conn;
  try {
    conn = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'vigha_db',
    });
  } catch (err) {
    console.error('❌ Cannot connect. Run setup.js first!', err.message);
    process.exit(1);
  }

  try {
    // =========================================
    // 1. USERS
    // =========================================
    console.log('Creating users...');
    const hash     = await bcrypt.hash('password123', 10);
    const adminHash = await bcrypt.hash('admin123', 10);

    const usersData = [
      { name: 'Admin User',    email: 'admin@vigha.com',   password: adminHash,  role: 'admin',  phone: null,          agency: null },
      { name: 'Rajesh Sharma', email: 'rajesh@broker.com', password: hash,       role: 'broker', phone: '9876543210',   agency: 'Sharma Properties' },
      { name: 'Priya Patel',   email: 'priya@broker.com',  password: hash,       role: 'broker', phone: '9876543211',   agency: 'Patel Realty' },
      { name: 'Mohan Gupta',   email: 'mohan@broker.com',  password: hash,       role: 'broker', phone: '9876543212',   agency: 'Gupta Estates' },
      { name: 'Sneha Joshi',   email: 'sneha@broker.com',  password: hash,       role: 'broker', phone: '9876543213',   agency: 'Joshi & Sons' },
      { name: 'Arjun Mehta',   email: 'arjun@buyer.com',   password: hash,       role: 'buyer',  phone: '9876543214',   agency: null },
      { name: 'Kavita Singh',  email: 'kavita@buyer.com',  password: hash,       role: 'buyer',  phone: '9876543215',   agency: null },
      { name: 'Rohan Desai',   email: 'rohan@buyer.com',   password: hash,       role: 'buyer',  phone: '9876543216',   agency: null },
      { name: 'Neha Kapoor',   email: 'neha@buyer.com',    password: hash,       role: 'buyer',  phone: '9876543217',   agency: null },
      { name: 'Vikram Rao',    email: 'vikram@buyer.com',  password: hash,       role: 'buyer',  phone: '9876543218',   agency: null },
    ];

    const uid = {};
    for (const u of usersData) {
      const [ex] = await conn.query('SELECT id FROM users WHERE email = ?', [u.email]);
      if (ex.length > 0) { uid[u.email] = ex[0].id; continue; }
      const [r] = await conn.query(
        'INSERT INTO users (name, email, password, role, phone, agency_name) VALUES (?,?,?,?,?,?)',
        [u.name, u.email, u.password, u.role, u.phone, u.agency]
      );
      uid[u.email] = r.insertId;
    }
    console.log(`✅ Users: ${Object.keys(uid).length}`);

    // =========================================
    // 2. PROPERTIES (30)
    // =========================================
    console.log('Creating properties...');

    const props = [
      // title, description, land_type, survey_no, state, district, taluka, village, location, area_val, area_unit, price, total_price, features, status, user_id
      ['Green Valley Farm',        'Fertile agricultural land with canal access',          'Agricultural Land', '12/A', 'Gujarat',     'Ahmedabad',   'Daskroi',    'Shela',      'Shela, Daskroi, Ahmedabad, Gujarat',         5.5,  'Acre', 1500000,  8250000,  'Electricity,Canal Water,Fencing',       'ACTIVE', uid['rajesh@broker.com']],
      ['Sunrise Residential Plot', 'Corner plot near main road',                          'Residential Plot',  '34/B', 'Gujarat',     'Ahmedabad',   'Sanand',     'Bopal',      'Bopal, Sanand, Ahmedabad, Gujarat',          0.25, 'Acre', 8500000,  2125000,  'Electricity,Water Well,Highway Access', 'ACTIVE', uid['rajesh@broker.com']],
      ['Highway Commercial Land',  'Prime commercial land on NH-48',                      'Commercial',        '45/C', 'Gujarat',     'Ahmedabad',   'Dholka',     'Dholka',     'Dholka, Dholka, Ahmedabad, Gujarat',         2.0,  'Acre', 5000000,  10000000, 'Electricity,Highway Access',           'ACTIVE', uid['rajesh@broker.com']],
      ['Industrial Zone Plot',     'Industrial plot with 3-phase electricity',            'Industrial',        '56/D', 'Gujarat',     'Surat',       'Choryasi',   'Sachin',     'Sachin, Choryasi, Surat, Gujarat',          10.0, 'Acre', 3000000,  30000000, 'Electricity,Highway Access',           'ACTIVE', uid['rajesh@broker.com']],
      ['Mango Orchard Land',       'Established mango orchard, borewell available',       'Agricultural Land', '23/E', 'Gujarat',     'Vadodara',    'Savli',      'Karjan',     'Karjan, Savli, Vadodara, Gujarat',           8.0,  'Acre', 800000,   6400000,  'Water Well,Fencing',                   'SOLD',   uid['rajesh@broker.com']],
      ['River View Farm',          'Agricultural land with river frontage',               'Agricultural Land', '67/F', 'Rajasthan',   'Udaipur',     'Girwa',      'Fatehsagar', 'Fatehsagar, Girwa, Udaipur, Rajasthan',      6.0,  'Acre', 1200000,  7200000,  'Canal Water,Fencing',                  'ACTIVE', uid['rajesh@broker.com']],
      ['Posh Residential Plot',    'Premium plot in gated community',                    'Residential Plot',  '78/G', 'Gujarat',     'Surat',       'Kamrej',     'Kamrej',     'Kamrej, Kamrej, Surat, Gujarat',             0.5,  'Acre', 12000000, 6000000,  'Electricity,Water Well,Fencing',       'ACTIVE', uid['rajesh@broker.com']],
      ['Farmhouse Land',           'Land with existing farmhouse structure',              'Agricultural Land', '89/H', 'Gujarat',     'Anand',       'Anand',      'Vithal',     'Vithal, Anand, Anand, Gujarat',              4.0,  'Acre', 2000000,  8000000,  'Electricity,Farm House',               'ACTIVE', uid['priya@broker.com']],
      ['City Center Plot',         'Excellent location for retail or office',             'Commercial',        '90/I', 'Maharashtra', 'Mumbai',      'Thane',      'Thane',      'Thane, Thane, Mumbai, Maharashtra',          0.1,  'Acre', 25000000, 2500000,  'Electricity,Highway Access',           'ACTIVE', uid['priya@broker.com']],
      ['Agricultural Land Mehsana','Flat land with road access',                          'Agricultural Land', '11/J', 'Gujarat',     'Mehsana',     'Vijapur',    'Vijapur',    'Vijapur, Vijapur, Mehsana, Gujarat',        12.0, 'Acre', 500000,   6000000,  'Electricity,Water Well',               'ACTIVE', uid['priya@broker.com']],
      ['Residential Layout Plot',  'Plot in approved residential layout',                 'Residential Plot',  '22/K', 'Gujarat',     'Gandhinagar', 'Mansa',      'Mansa',      'Mansa, Mansa, Gandhinagar, Gujarat',          0.3,  'Acre', 6000000,  1800000,  'Electricity,Water Well',               'ACTIVE', uid['priya@broker.com']],
      ['Cotton Farm',              'Fertile black soil for cotton cultivation',            'Agricultural Land', '33/L', 'Gujarat',     'Rajkot',      'Jetpur',     'Jetpur',     'Jetpur, Jetpur, Rajkot, Gujarat',           15.0, 'Acre', 600000,   9000000,  'Water Well,Fencing',                   'HIDDEN', uid['priya@broker.com']],
      ['Warehouse Land',           'Industrial land near logistics hub',                  'Industrial',        '44/M', 'Gujarat',     'Surat',       'Olpad',      'Olpad',      'Olpad, Olpad, Surat, Gujarat',               5.0,  'Acre', 2500000,  12500000, 'Electricity,Highway Access',           'ACTIVE', uid['priya@broker.com']],
      ['Lakeview Farmland',        'Scenic farmland with lake view',                     'Agricultural Land', '55/N', 'Rajasthan',   'Jaipur',      'Amer',       'Amer',       'Amer, Amer, Jaipur, Rajasthan',              7.0,  'Acre', 1800000,  12600000, 'Canal Water,Fencing,Farm House',       'ACTIVE', uid['priya@broker.com']],
      ['Tech Park Land',           'IT/tech zone approved commercial land',               'Commercial',        '66/O', 'Gujarat',     'Ahmedabad',   'Bopal',      'SG Highway', 'SG Highway, Bopal, Ahmedabad, Gujarat',      1.5,  'Acre', 18000000, 27000000, 'Electricity,Highway Access',           'ACTIVE', uid['mohan@broker.com']],
      ['Sugarcane Farm',           'Irrigated sugarcane farmland',                        'Agricultural Land', '77/P', 'Maharashtra', 'Kolhapur',    'Hatkanangle','Rukadi',     'Rukadi, Hatkanangle, Kolhapur, Maharashtra', 9.0,  'Acre', 900000,   8100000,  'Canal Water,Fencing',                  'ACTIVE', uid['mohan@broker.com']],
      ['Villa Plot Ahmedabad',     'Plot in residential society',                         'Residential Plot',  '88/Q', 'Gujarat',     'Ahmedabad',   'Narol',      'Narol',      'Narol, Narol, Ahmedabad, Gujarat',           0.04, 'Acre', 4500000,  180000,   'Electricity,Water Well',               'ACTIVE', uid['mohan@broker.com']],
      ['Wheat Farm',               'Fertile wheat farming land in open area',             'Agricultural Land', '99/R', 'Rajasthan',   'Jodhpur',     'Mandore',    'Mandore',    'Mandore, Mandore, Jodhpur, Rajasthan',      11.0, 'Acre', 700000,   7700000,  'Water Well',                           'ACTIVE', uid['mohan@broker.com']],
      ['Mini Industrial Plot',     'Suitable for small manufacturing',                    'Industrial',        '10/S', 'Gujarat',     'Vadodara',    'Padra',      'Padra',      'Padra, Padra, Vadodara, Gujarat',            2.0,  'Acre', 3500000,  7000000,  'Electricity,Highway Access',           'SOLD',   uid['mohan@broker.com']],
      ['Banana Farm',              'High yield banana plantation land',                   'Agricultural Land', '20/T', 'Gujarat',     'Surat',       'Bardoli',    'Bardoli',    'Bardoli, Bardoli, Surat, Gujarat',           3.0,  'Acre', 1100000,  3300000,  'Canal Water,Water Well',               'ACTIVE', uid['mohan@broker.com']],
      ['Commercial Shop Land',     'Prime land for commercial complex',                   'Commercial',        '30/U', 'Gujarat',     'Surat',       'Udhna',      'Udhna',      'Udhna, Udhna, Surat, Gujarat',               0.2,  'Acre', 10000000, 2000000,  'Electricity,Highway Access',           'ACTIVE', uid['mohan@broker.com']],
      ['Heritage Farm',            'Ancestral farmland with water channel',               'Agricultural Land', '40/V', 'Gujarat',     'Ahmedabad',   'Bavla',      'Bavla',      'Bavla, Bavla, Ahmedabad, Gujarat',           6.5,  'Acre', 950000,   6175000,  'Canal Water,Fencing',                  'ACTIVE', uid['sneha@broker.com']],
      ['Corner Commercial Plot',   'Highly visible corner plot for showroom',             'Commercial',        '50/W', 'Gujarat',     'Vadodara',    'Vadodara',   'Karelibaug', 'Karelibaug, Vadodara, Vadodara, Gujarat',    0.15, 'Acre', 15000000, 2250000,  'Electricity,Highway Access',           'ACTIVE', uid['sneha@broker.com']],
      ['Eco Farm',                 'Organic farming potential land',                      'Agricultural Land', '60/X', 'Gujarat',     'Patan',       'Patan',      'Patan',      'Patan, Patan, Patan, Gujarat',              10.0, 'Acre', 550000,   5500000,  'Water Well,Fencing',                   'ACTIVE', uid['sneha@broker.com']],
      ['IT Corridor Plot',         'Plot in upcoming IT corridor',                        'Commercial',        '70/Y', 'Gujarat',     'Gandhinagar', 'Gandhinagar','Gift City',  'Gift City, Gandhinagar, Gandhinagar, Gujarat', 0.5,'Acre', 22000000, 11000000, 'Electricity,Highway Access',           'ACTIVE', uid['sneha@broker.com']],
      ['Riverside Residential',    'Beautiful riverside residential plot',                'Residential Plot',  '80/Z', 'Gujarat',     'Anand',       'Anand',      'Anand',      'Anand, Anand, Anand, Gujarat',               0.2,  'Acre', 7500000,  1500000,  'Electricity,Water Well',               'ACTIVE', uid['sneha@broker.com']],
      ['Greenhouse Farm',          'Land with existing greenhouse infrastructure',        'Agricultural Land', '91/A', 'Gujarat',     'Ahmedabad',   'Dholka',     'Dholka',     'Dholka, Dholka, Ahmedabad, Gujarat',         4.0,  'Acre', 1300000,  5200000,  'Electricity,Water Well,Fencing',       'ACTIVE', uid['sneha@broker.com']],
      ['Township Plot',            'Plot in approved township project',                   'Residential Plot',  '92/B', 'Gujarat',     'Ahmedabad',   'Sanand',     'Sanand',     'Sanand, Sanand, Ahmedabad, Gujarat',          0.1,  'Acre', 5500000,  550000,   'Electricity,Water Well',               'HIDDEN', uid['sneha@broker.com']],
      ['Cold Storage Land',        'Industrial land near cold storage hub',               'Industrial',        '93/C', 'Gujarat',     'Anand',       'Anand',      'Anand',      'Anand, Anand, Anand, Gujarat',               3.5,  'Acre', 4000000,  14000000, 'Electricity,Highway Access',           'ACTIVE', uid['sneha@broker.com']],
      ['Sun Farm',                 'South facing farmland, excellent sunlight',           'Agricultural Land', '94/D', 'Rajasthan',   'Jaipur',      'Jaipur',     'Mansarovar', 'Mansarovar, Jaipur, Jaipur, Rajasthan',      8.0,  'Acre', 1600000,  12800000, 'Water Well,Fencing',                   'ACTIVE', uid['sneha@broker.com']],
    ];

    let propCount = 0;
    const propIdMap = [];
    for (const p of props) {
      const [ex] = await conn.query('SELECT id FROM properties WHERE title=? AND user_id=?', [p[0], p[16]]);
      if (ex.length > 0) { propIdMap.push(ex[0].id); continue; }
      const [r] = await conn.query(
        `INSERT INTO properties
          (title,description,land_type,survey_number,state,district,taluka,village,location,
           area_value,area_unit,price,total_price,features,status,user_id)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        p
      );
      propIdMap.push(r.insertId);
      propCount++;
    }
    console.log(`✅ Properties: ${propCount} created (${propIdMap.length} total)`);

    // =========================================
    // 3. BUY REQUESTS (10)
    // =========================================
    console.log('Creating buy requests...');

    const reqs = [
      // user_id, land_type, pref_name, target_area, state, district, taluka, village, location, area_unit, area_min, area_max, budget_min, budget_max, road_type, features
      [uid['arjun@buyer.com'],  'Agricultural Land', 'Farmland near Shela',   'Near water source', 'Gujarat',   'Ahmedabad',   'Daskroi',    'Shela',      'Shela, Daskroi, Ahmedabad, Gujarat',          'Acre', 4,    8,    1000000,  2000000,  'Tar Road (Pakka)',  'Electricity,Water Well'],
      [uid['arjun@buyer.com'],  'Residential Plot',  'Bopal city plot',       'Near school',       'Gujarat',   'Ahmedabad',   'Sanand',     'Bopal',      'Bopal, Sanand, Ahmedabad, Gujarat',           'Acre', 0.1,  0.5,  7000000,  12000000, 'Tar Road (Pakka)',  'Electricity,Water Well'],
      [uid['kavita@buyer.com'], 'Agricultural Land', 'Farm in Anand',         'Irrigated land',    'Gujarat',   'Anand',       'Anand',      'Anand',      'Anand, Anand, Anand, Gujarat',                'Acre', 3,    6,    1500000,  2500000,  'Tar Road (Pakka)',  'Canal Water,Fencing'],
      [uid['kavita@buyer.com'], 'Commercial',        'Showroom land',         'High traffic area', 'Gujarat',   'Vadodara',    'Vadodara',   'Karelibaug', 'Karelibaug, Vadodara, Vadodara, Gujarat',     'Acre', 0.1,  0.3,  12000000, 18000000, 'Tar Road (Pakka)',  'Electricity,Highway Access'],
      [uid['rohan@buyer.com'],  'Agricultural Land', 'Jaipur farmland',       '',                  'Rajasthan', 'Jaipur',      'Jaipur',     'Mansarovar', 'Mansarovar, Jaipur, Jaipur, Rajasthan',       'Acre', 5,    10,   1200000,  2000000,  'Soil Road (Kachha)','Water Well,Fencing'],
      [uid['rohan@buyer.com'],  'Industrial',        'Small factory land',    '',                  'Gujarat',   'Surat',       'Olpad',      'Olpad',      'Olpad, Olpad, Surat, Gujarat',                'Acre', 2,    5,    2000000,  3500000,  'Tar Road (Pakka)',  'Electricity,Highway Access'],
      [uid['neha@buyer.com'],   'Agricultural Land', 'Organic farm Dholka',   '',                  'Gujarat',   'Ahmedabad',   'Dholka',     'Dholka',     'Dholka, Dholka, Ahmedabad, Gujarat',          'Acre', 3,    6,    1000000,  1600000,  'Tar Road (Pakka)',  'Water Well,Fencing'],
      [uid['neha@buyer.com'],   'Residential Plot',  'Weekend home Anand',    '',                  'Gujarat',   'Anand',       'Anand',      'Anand',      'Anand, Anand, Anand, Gujarat',                'Acre', 0.1,  0.3,  6000000,  9000000,  'Tar Road (Pakka)',  'Electricity'],
      [uid['vikram@buyer.com'], 'Agricultural Land', 'Bardoli farmland',      '',                  'Gujarat',   'Surat',       'Bardoli',    'Bardoli',    'Bardoli, Bardoli, Surat, Gujarat',            'Acre', 2,    5,    900000,   1500000,  'Soil Road (Kachha)','Canal Water'],
      [uid['vikram@buyer.com'], 'Commercial',        'IT office land',        '',                  'Gujarat',   'Gandhinagar', 'Gandhinagar','Gift City',  'Gift City, Gandhinagar, Gandhinagar, Gujarat', 'Acre', 0.3,  0.8,  18000000, 25000000, 'Tar Road (Pakka)',  'Electricity,Highway Access'],
    ];

    let reqCount = 0;
    const reqIds = [];
    for (const r of reqs) {
      const [ex] = await conn.query(
        'SELECT id FROM buy_requests WHERE user_id=? AND location=? AND budget_min=?',
        [r[0], r[8], r[12]]
      );
      if (ex.length > 0) { reqIds.push(ex[0].id); continue; }
      const [res] = await conn.query(
        `INSERT INTO buy_requests
          (user_id,land_type,preferred_name,target_area,state,district,taluka,village,
           location,area_unit,area_min,area_max,budget_min,budget_max,road_type,features)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        r
      );
      reqIds.push(res.insertId);
      reqCount++;
    }
    console.log(`✅ Buy requests: ${reqCount} created`);

    // =========================================
    // 4. MATCHING
    // =========================================
    console.log('Running match algorithm...');
    const [allProps] = await conn.query("SELECT * FROM properties WHERE status='ACTIVE'");
    const [allReqs]  = await conn.query('SELECT * FROM buy_requests');

    let matchCount = 0;
    for (const prop of allProps) {
      for (const req of allReqs) {
        let score = 0;

        // Location match (+50)
        const pLoc = (prop.location || '').toLowerCase();
        const rLoc = (req.location  || '').toLowerCase();
        const reqWords = rLoc.split(',').map(w => w.trim()).filter(w => w.length > 2);
        if (reqWords.some(word => pLoc.includes(word))) score += 50;

        // Budget match (+25)
        if (Number(prop.price) >= Number(req.budget_min) &&
            Number(prop.price) <= Number(req.budget_max)) score += 25;

        // Land type match (+25)
        if (prop.land_type && req.land_type &&
            prop.land_type.toLowerCase() === req.land_type.toLowerCase()) score += 25;

        if (score > 0) {
          const [ex] = await conn.query(
            'SELECT id FROM matches WHERE property_id=? AND request_id=?',
            [prop.id, req.id]
          );
          if (ex.length === 0) {
            await conn.query(
              'INSERT INTO matches (property_id, request_id, match_score) VALUES (?,?,?)',
              [prop.id, req.id, score]
            );
            matchCount++;
          }
        }
      }
    }
    console.log(`✅ Matches created: ${matchCount}`);

    // =========================================
    // 5. ACTIVITY LOGS
    // =========================================
    const [logCount] = await conn.query('SELECT COUNT(*) as c FROM activity_logs');
    if (logCount[0].c === 0) {
      await conn.query(`
        INSERT INTO activity_logs (user_id, action, details) VALUES
        (?, 'USER_REGISTERED', 'Admin account initialised'),
        (?, 'PROPERTY_ADDED',  'Green Valley Farm listed at ₹1500000'),
        (?, 'PROPERTY_ADDED',  'Sunrise Residential Plot listed at ₹8500000'),
        (?, 'PROPERTY_SOLD',   'Mango Orchard Land marked as SOLD'),
        (?, 'PROPERTY_ADDED',  'Highway Commercial Land listed at ₹5000000')
      `, [
        uid['admin@vigha.com'],
        uid['rajesh@broker.com'],
        uid['rajesh@broker.com'],
        uid['rajesh@broker.com'],
        uid['rajesh@broker.com'],
      ]);
      console.log('✅ Activity logs seeded');
    }

    // =========================================
    // SUMMARY
    // =========================================
    const [[{ c: uC }]] = await conn.query('SELECT COUNT(*) as c FROM users');
    const [[{ c: pC }]] = await conn.query('SELECT COUNT(*) as c FROM properties');
    const [[{ c: rC }]] = await conn.query('SELECT COUNT(*) as c FROM buy_requests');
    const [[{ c: mC }]] = await conn.query('SELECT COUNT(*) as c FROM matches');
    const [[{ c: lC }]] = await conn.query('SELECT COUNT(*) as c FROM activity_logs');

    console.log('\n🎉 Seed complete!\n');
    console.log('┌─────────────────────────────────┐');
    console.log(`│  Users         : ${String(uC).padEnd(14)}│`);
    console.log(`│  Properties    : ${String(pC).padEnd(14)}│`);
    console.log(`│  Buy Requests  : ${String(rC).padEnd(14)}│`);
    console.log(`│  Matches       : ${String(mC).padEnd(14)}│`);
    console.log(`│  Activity Logs : ${String(lC).padEnd(14)}│`);
    console.log('└─────────────────────────────────┘');
    console.log('\nTest accounts (password123 for all except admin):');
    console.log('  Admin:  admin@vigha.com   / admin123');
    console.log('  Broker: rajesh@broker.com / password123');
    console.log('  Broker: priya@broker.com  / password123');
    console.log('  Buyer:  arjun@buyer.com   / password123');
    console.log('  Buyer:  kavita@buyer.com  / password123\n');
    console.log('Now run:  npm start\n');

  } catch (err) {
    console.error('❌ Seed error:', err.message);
  } finally {
    await conn.end();
  }
}

seed();

