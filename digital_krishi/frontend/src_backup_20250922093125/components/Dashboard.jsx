import React from 'react';
import PropTypes from 'prop-types';

function Dashboard({ language }) {
  const recentQueries = [
    { query: 'When to harvest rice?', time: '2025-09-20 14:30' },
    { query: 'Tomato disease symptoms', time: '2025-09-19 10:15' },
  ];
  const topCrops = ['Rice', 'Coconut', 'Banana', 'Tea'];
  const stats = { queries: 1024, users: 256, sessions: 512 };

  return (
    <div className="dashboard">
      <h2>{language === 'en' ? 'Analytics Dashboard' : 'വിവരശേഖരണ പട്ടിക'}</h2>
      <div className="card">
        <h3>{language === 'en' ? 'Recent Queries' : 'സമീപകാല ചോദികൾ'}</h3>
        <ul>
          {recentQueries.map((item, i) => (
            <li key={i}>{item.query} - {item.time}</li>
          ))}
        </ul>
      </div>
      <div className="card">
        <h3>{language === 'en' ? 'Top Crops' : 'പ്രധാന വിളകൾ'}</h3>
        <ul>
          {topCrops.map((crop, i) => <li key={i}>{crop}</li>)}
        </ul>
      </div>
      <div className="card">
        <h3>{language === 'en' ? 'Usage Stats' : 'ഉപയോഗ വിവരങ്ങൾ'}</h3>
        <p>{language === 'en' ? 'Total Queries' : 'മൊത്തം ചോദ്യങ്ങൾ'}: {stats.queries}</p>
        <p>{language === 'en' ? 'Users' : 'ഉപയോക്താക്കൾ'}: {stats.users}</p>
        <p>{language === 'en' ? 'Sessions' : 'സെഷനുകൾ'}: {stats.sessions}</p>
      </div>
    </div>
  );
}

Dashboard.propTypes = {
  language: PropTypes.string.isRequired,
};

export default Dashboard;
