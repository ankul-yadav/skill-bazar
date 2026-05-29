// PM2 process manager configuration
// Use this if you prefer PM2 over Docker

module.exports = {
  apps: [
    {
      name:         'skillbazar-backend',
      script:       './backend/server.js',
      instances:    'max',          // use all CPU cores
      exec_mode:    'cluster',
      watch:        false,
      max_memory_restart: '500M',
      env_production: {
        NODE_ENV:  'production',
        PORT:      5000,
      },
      error_file:   './logs/backend-error.log',
      out_file:     './logs/backend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
    },
  ],
};
