// babel.config.js
module.exports = {
  presets: ['module:metro-react-native-babel-preset'],
  plugins: [
    ['module:react-native-dotenv', {
      moduleName: '@env',
      path: '.env',
      safe: true,
      allowUndefined: false,
    }],
    ['@babel/plugin-transform-runtime', {
      regenerator: true,
      helpers: true,
    }]
  ],
};