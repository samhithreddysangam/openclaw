module.exports = {
  apps: [
    {
      name: 'agrifriend-backend',
      script: './dist/index.js',
      instances: 1,
      exec_mode: 'fork',
      watch: false,
      max_memory_restart: '500M',
      env: {
        NODE_ENV: 'production',
        PORT: 3001,
      },
      env_development: {
        NODE_ENV: 'development',
        PORT: 3001,
      },
      error_file: './logs/err.log',
      out_file: './logs/out.log',
      log_file: './logs/combined.log',
      time: true,
      max_restarts: 10,
      restart_delay: 5000,
      autorestart: true,
      kill_timeout: 5000,
      listen_timeout: 3000,
    },
  ],
};
