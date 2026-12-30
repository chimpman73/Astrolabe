const AppManager = require('./AppManager');
const FileService = require('./FileService');
const ShapeRepository = require('./ShapeRepository');
const DialogService = require('./DialogService');
const ShapeGeneratorService = require('./ShapeGeneratorService');
const IpcController = require('./IpcController');

const appManager = new AppManager();
appManager.init();

const fileService = new FileService();
const shapeRepository = new ShapeRepository();
const dialogService = new DialogService(appManager);
const shapeGeneratorService = new ShapeGeneratorService();
const ipcController = new IpcController({
  fileService,
  shapeRepository,
  dialogService,
  shapeGeneratorService,
});
ipcController.init();
