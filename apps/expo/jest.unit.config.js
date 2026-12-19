// Plain unit tests that need no React Native environment (e.g. src/lib/heatSignature).
module.exports = {
  rootDir: ".",
  testEnvironment: "node",
  testMatch: ["<rootDir>/src/lib/**/*.test.tsx"],
  // hyparquet is published as ES modules only: Babel turns it into CommonJS for these tests.
  transform: {
    "^.+/node_modules/hyparquet/.+\.js$": [
      "babel-jest",
      { configFile: false, babelrc: false, plugins: ["@babel/plugin-transform-modules-commonjs"] },
    ],
    "^.+\.tsx?$": [
      "ts-jest",
      {
        diagnostics: false,
        tsconfig: { jsx: "react", esModuleInterop: true, resolveJsonModule: true, module: "commonjs", target: "es2020" },
      },
    ],
  },
  transformIgnorePatterns: ["/node_modules/(?!hyparquet/)"],
};
