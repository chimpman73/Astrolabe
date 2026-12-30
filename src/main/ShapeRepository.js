const fs = require('fs');
const path = require('path');
const { app } = require('electron');
const { sanitizeShapeName } = require('./shapePipeline');

class ShapeRepository {
  #resolveWithinDir(baseDir, filename) {
    const resolvedBase = path.resolve(baseDir);
    const resolvedTarget = path.resolve(resolvedBase, filename);
    const prefix = resolvedBase.endsWith(path.sep) ? resolvedBase : resolvedBase + path.sep;
    const normBase = process.platform === 'win32' ? prefix.toLowerCase() : prefix;
    const normTarget = process.platform === 'win32' ? resolvedTarget.toLowerCase() : resolvedTarget;
    if (!normTarget.startsWith(normBase)) {
      return null;
    }
    return resolvedTarget;
  }

  #getBuiltInDir() {
    return app.isPackaged
      ? path.join(process.resourcesPath, 'assets', 'shapes')
      : path.join(app.getAppPath(), 'assets', 'shapes');
  }

  #getCustomDir() {
    return path.join(app.getPath('userData'), 'shapes');
  }

  async #readShapeAsset(filename) {
    const dirs = [this.#getCustomDir(), this.#getBuiltInDir()];
    for (const dir of dirs) {
      const targetPath = this.#resolveWithinDir(dir, filename);
      if (!targetPath) continue;
      try {
        return await fs.promises.readFile(targetPath, 'utf8');
      } catch (err) {
        if (err && err.code !== 'ENOENT') throw err;
      }
    }
    return null;
  }

  async listShapesDirectory() {
    try {
      const builtInPath = this.#getBuiltInDir();
      const customPath = this.#getCustomDir();
      const shapesSet = new Set();

      try {
        const files = await fs.promises.readdir(builtInPath);
        files.filter((f) => f.endsWith('.svg')).forEach((f) => shapesSet.add(f.replace('.svg', '')));
      } catch (err) {
        if (!err || err.code !== 'ENOENT') throw err;
      }

      await fs.promises.mkdir(customPath, { recursive: true });
      const customFiles = await fs.promises.readdir(customPath);
      customFiles.filter((f) => f.endsWith('.svg')).forEach((f) => shapesSet.add(f.replace('.svg', '')));

      return { success: true, data: Array.from(shapesSet) };
    } catch (err) {
      return { success: false, error: err.message, code: 'ERR_SHAPES_DIR_READ_FAILED' };
    }
  }

  async loadShape(shapeName) {
    try {
      const cleanName = sanitizeShapeName(shapeName);
      if (!cleanName) {
        return { success: false, error: 'Invalid shape name.', code: 'ERR_INVALID_INPUT' };
      }

      const content = await this.#readShapeAsset(`${cleanName}.svg`);
      if (content !== null) {
        return { success: true, data: content };
      }

      return { success: false, error: 'Shape not found.', code: 'ERR_SHAPE_NOT_FOUND' };
    } catch (err) {
      return { success: false, error: err.message, code: 'ERR_SHAPE_READ_FAILED' };
    }
  }

  async loadShapeSkeleton(shapeName) {
    try {
      const cleanName = sanitizeShapeName(shapeName);
      if (!cleanName) {
        return { success: false, error: 'Invalid shape name.', code: 'ERR_INVALID_INPUT' };
      }

      const content = await this.#readShapeAsset(`${cleanName}_skeleton.json`);
      if (content !== null) {
        return { success: true, data: JSON.parse(content) };
      }

      return { success: false, error: 'Skeleton not found.', code: 'ERR_SKELETON_NOT_FOUND' };
    } catch (err) {
      return { success: false, error: err.message, code: 'ERR_SKELETON_READ_FAILED' };
    }
  }

  async saveCustomShape(shapeName, svgContent, skeletonData) {
    try {
      const cleanName = sanitizeShapeName(shapeName);
      if (!cleanName) {
        return { success: false, error: 'Invalid shape name.', code: 'ERR_INVALID_INPUT' };
      }

      const customDir = this.#getCustomDir();
      await fs.promises.mkdir(customDir, { recursive: true });

      const svgPath = this.#resolveWithinDir(customDir, `${cleanName}.svg`);
      const jsonPath = this.#resolveWithinDir(customDir, `${cleanName}_skeleton.json`);
      if (!svgPath || !jsonPath) {
        return { success: false, error: 'Invalid shape path.', code: 'ERR_INVALID_INPUT' };
      }

      await fs.promises.writeFile(svgPath, svgContent, 'utf8');
      await fs.promises.writeFile(jsonPath, JSON.stringify(skeletonData), 'utf8');

      return { success: true };
    } catch (err) {
      return { success: false, error: err.message, code: 'ERR_SHAPE_SAVE_FAILED' };
    }
  }

  async deleteCustomShape(shapeName) {
    try {
      const cleanName = sanitizeShapeName(shapeName);
      if (!cleanName) {
        return { success: false, error: 'Invalid shape name.', code: 'ERR_INVALID_INPUT' };
      }

      const customDir = this.#getCustomDir();
      const targets = [
        this.#resolveWithinDir(customDir, `${cleanName}.svg`),
        this.#resolveWithinDir(customDir, `${cleanName}_skeleton.json`),
      ];

      for (const target of targets) {
        if (!target) {
          return { success: false, error: 'Invalid shape path.', code: 'ERR_INVALID_INPUT' };
        }
        try {
          await fs.promises.unlink(target);
        } catch (err) {
          if (!err || err.code !== 'ENOENT') throw err;
        }
      }

      return { success: true };
    } catch (err) {
      return { success: false, error: err.message, code: 'ERR_SHAPE_DELETE_FAILED' };
    }
  }
}

module.exports = ShapeRepository;
