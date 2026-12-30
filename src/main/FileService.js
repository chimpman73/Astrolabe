const fs = require('fs');
const path = require('path');
const { app } = require('electron');

class FileService {
  #approvedSaveDirs = null;

  constructor() {}

  #getApprovedDirsConfigPath() {
    return path.join(app.getPath('userData'), 'approved_dirs.json');
  }

  async #getApprovedSaveDirs() {
    if (this.#approvedSaveDirs) return this.#approvedSaveDirs;

    const dirs = new Set([
      path.resolve(path.join(app.getPath('userData'), 'saves')),
      path.resolve(path.join(app.getAppPath(), 'saves')),
    ]);

    try {
      const raw = await fs.promises.readFile(this.#getApprovedDirsConfigPath(), 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        parsed.forEach((d) => {
          if (typeof d === 'string' && d.trim()) {
            dirs.add(path.resolve(d));
          }
        });
      }
    } catch {
      // No saved allow-list yet
    }

    this.#approvedSaveDirs = dirs;
    return dirs;
  }

  async approveSaveDir(dirPath) {
    const dirs = await this.#getApprovedSaveDirs();
    const resolved = path.resolve(dirPath);
    if (!dirs.has(resolved)) {
      dirs.add(resolved);
      try {
        await fs.promises.writeFile(
          this.#getApprovedDirsConfigPath(),
          JSON.stringify(Array.from(dirs), null, 2),
          'utf8'
        );
      } catch (err) {
        console.warn('Failed to persist approved save directory:', err);
      }
    }
  }

  async #isPathInApprovedSaveDir(targetPath, allowExactDir = false) {
    const dirs = await this.#getApprovedSaveDirs();
    const resolvedTarget = path.resolve(targetPath);
    const normalizedTarget = process.platform === 'win32' ? resolvedTarget.toLowerCase() : resolvedTarget;

    for (const dir of dirs) {
      const normalizedDir = process.platform === 'win32' ? dir.toLowerCase() : dir;
      if (allowExactDir && normalizedTarget === normalizedDir) {
        return true;
      }
      const prefix = normalizedDir.endsWith(path.sep) ? normalizedDir : normalizedDir + path.sep;
      if (normalizedTarget.startsWith(prefix)) {
        return true;
      }
    }
    return false;
  }

  async listSavesDirectory(dirPath) {
    try {
      if (!dirPath || typeof dirPath !== 'string') {
        return { success: false, error: 'Directory path is empty.', code: 'ERR_DIR_NOT_FOUND' };
      }

      if (!(await this.#isPathInApprovedSaveDir(dirPath, true))) {
        return { success: false, error: 'Directory is not in approved save locations.', code: 'ERR_DIR_NOT_APPROVED' };
      }

      let files;
      try {
        files = await fs.promises.readdir(dirPath);
      } catch (err) {
        if (err && err.code === 'ENOENT') {
          return { success: false, error: 'Directory does not exist.', code: 'ERR_DIR_NOT_FOUND' };
        }
        throw err;
      }

      const jsonFiles = [];
      const readPromises = files
        .filter((file) => file.endsWith('.json'))
        .map(async (file) => {
          const fullPath = path.join(dirPath, file);
          try {
            const raw = await fs.promises.readFile(fullPath, 'utf8');
            const data = JSON.parse(raw);
            if (data.sphereName && (Array.isArray(data.objects) || data.version === 2)) {
              jsonFiles.push({
                filename: file,
                fullPath,
                sphereName: data.sphereName,
                campaignYear: data.campaignYear,
                campaignDay: data.campaignDay,
                epoch: data.epoch,
                currentSystemDate: data.currentSystemDate || 0,
              });
            }
          } catch (e) {
            console.warn(`Failed to parse file: ${file}`, e);
          }
        });

      await Promise.all(readPromises);
      return { success: true, data: jsonFiles };
    } catch (err) {
      return { success: false, error: err.message, code: 'ERR_DIR_READ_FAILED' };
    }
  }

  async loadJsonFile(filePath) {
    try {
      if (typeof filePath !== 'string' || !filePath.toLowerCase().endsWith('.json')) {
        return { success: false, error: 'Only .json files can be loaded.', code: 'ERR_INVALID_FILE_TYPE' };
      }
      if (!(await this.#isPathInApprovedSaveDir(filePath, false))) {
        return { success: false, error: 'File path is outside approved save directories.', code: 'ERR_PATH_NOT_APPROVED' };
      }

      const content = await fs.promises.readFile(filePath, 'utf8');
      return { success: true, data: JSON.parse(content) };
    } catch (err) {
      if (err && err.code === 'ENOENT') {
        return { success: false, error: 'File does not exist.', code: 'ERR_FILE_NOT_FOUND' };
      }
      return { success: false, error: err.message, code: 'ERR_FILE_READ_FAILED' };
    }
  }

  async saveJsonFile(filePath, data) {
    try {
      if (typeof filePath !== 'string' || !filePath.toLowerCase().endsWith('.json')) {
        return { success: false, error: 'Only .json files can be saved.', code: 'ERR_INVALID_FILE_TYPE' };
      }
      if (!(await this.#isPathInApprovedSaveDir(filePath, false))) {
        return { success: false, error: 'File path is outside approved save directories.', code: 'ERR_PATH_NOT_APPROVED' };
      }

      await fs.promises.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message, code: 'ERR_FILE_WRITE_FAILED' };
    }
  }

  async getDefaultSaveDirectory() {
    try {
      const defaultPath = path.join(app.getPath('userData'), 'saves');
      let existed = true;
      try {
        await fs.promises.access(defaultPath);
      } catch {
        existed = false;
      }

      if (!existed) {
        await fs.promises.mkdir(defaultPath, { recursive: true });
        try {
          const bundledSavesPath = path.join(app.getAppPath(), 'saves');
          const files = await fs.promises.readdir(bundledSavesPath);
          await Promise.all(
            files
              .filter((file) => file.endsWith('.json'))
              .map((file) =>
                fs.promises.copyFile(
                  path.join(bundledSavesPath, file),
                  path.join(defaultPath, file)
                )
              )
          );
        } catch (copyErr) {
          if (!copyErr || copyErr.code !== 'ENOENT') {
            console.error('Failed to copy default saves:', copyErr);
          }
        }
      }

      return { success: true, data: defaultPath };
    } catch (err) {
      return { success: false, error: err.message, code: 'ERR_GET_DEFAULT_SAVE_DIR_FAILED' };
    }
  }
}

module.exports = FileService;
