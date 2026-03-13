#!/usr/bin/env node

const Path = require ( "path" ) ;
const fs   = require ( "fs" ) ;

/**
 * @constructor
 * @param {string|File} path  - file path or existing File instance
 * @param {string}      name  - optional sub-path to join
 */
const File = function ( path, name )
{
if ( path instanceof File )
{
path = path.toString() ;
}
this.path = path ;
if ( name )
{
this.path = Path.join ( this.path, name ) ;
}
} ;

/**
 * @return {string} the file path
 */
File.prototype.toString = function()
{
return this.path ;
} ;

/**
 * @return {string} the base name of the file
 */
File.prototype.getName = function()
{
return Path.basename ( this.path ) ;
} ;

/**
 * @return {string} the parent directory path
 */
File.prototype.getParent = function()
{
return Path.dirname ( this.path ) ;
} ;

/**
 * @return {File} the parent directory as a File
 */
File.prototype.getParentFile = function()
{
return new File ( this.getParent() ) ;
} ;

/**
 * @return {string} the resolved absolute parent directory path
 */
File.prototype.getParentAbsolute = function()
{
return fs.realpathSync ( Path.dirname ( this.path ) ) ;
} ;

/**
 * @return {string} file contents as UTF-8 string
 */
File.prototype.getString = function()
{
return fs.readFileSync ( this.path, 'utf8' ) ;
} ;

/**
 * @return {Buffer} file contents as a Buffer
 */
File.prototype.toBuffer = function()
{
return fs.readFileSync ( this.path ) ;
} ;

/**
 * @param {string|null|undefined} enc   - encoding; undefined → 'utf8', false → null (binary)
 * @param {string}                mode  - optional flags (e.g. 'a' for append)
 * @return {WriteStream}
 */
File.prototype.getWriteStream = function ( enc, mode )
{
if ( enc === undefined ) enc = 'utf8' ;
if ( enc === false ) enc = null ;
if ( mode )
{
return fs.createWriteStream ( this.path, { encoding: enc, flags: mode } ) ;
}
return fs.createWriteStream ( this.path, { encoding: enc } ) ;
} ;

/**
 * @return {ReadStream} UTF-8 character read stream
 */
File.prototype.getCharStream = function()
{
return this._getReadStream ( "utf8" ) ;
} ;

/**
 * @return {ReadStream} binary read stream
 */
File.prototype.getBinaryStream = function()
{
return this._getReadStream ( null ) ;
} ;

File.prototype._getReadStream = function ( enc )
{
return fs.createReadStream ( this.path, { flags: 'r', encoding: enc || null, fd: null, autoClose: true } ) ;
} ;

/**
 * Write data to the file synchronously.
 * Supports string, Buffer, or any object with a toWriteStream(ws) method.
 * @param {string|Buffer|object} o  - data to write; falsy → create empty file
 */
File.prototype.write = function ( o )
{
  if ( !o )
  {
    fs.writeFileSync ( this.path, '' ) ;
    return ;
  }
  if ( typeof o === 'string' || o instanceof Buffer )
  {
    fs.writeFileSync ( this.path, o ) ;
    return ;
  }
  if ( typeof o.toWriteStream === 'function' )
  {
    const ws = this.getWriteStream() ;
    o.toWriteStream ( ws ) ;
    ws.end() ;
    return ;
  }
  fs.writeFileSync ( this.path, String ( o ) ) ;
} ;

/**
 * @return {fs.Stats}
 */
File.prototype.stat = function()
{
return fs.statSync ( this.toString() ) ;
} ;

/*
stats.isFile()
stats.isDirectory()
stats.isBlockDevice()
stats.isCharacterDevice()
stats.isSymbolicLink() (only valid with fs.lstat())
stats.isFIFO()
stats.isSocket()
*/

/**
 * @return {boolean} true if the path exists
 */
File.prototype.exists = function()
{
try
{
fs.statSync ( this.toString() ) ;
return true ;
}
catch ( exc )
{
return false ;
}
} ;

/**
 * @return {boolean} true if the path is a symbolic link
 */
File.prototype.isSymbolicLink = function()
{
try
{
return fs.lstatSync ( this.toString() ).isSymbolicLink() ;
}
catch ( exc )
{
return false ;
}
} ;

/**
 * @return {number} file size in bytes
 */
File.prototype.length = function()
{
return fs.statSync ( this.toString() ).size ;
} ;

/**
 * @return {number} last-modified timestamp (ms since epoch)
 */
File.prototype.lastModified = function()
{
return fs.statSync ( this.toString() ).mtime.getTime() ;
} ;

/**
 * @return {boolean} true if path is a regular file
 */
File.prototype.isFile = function()
{
try
{
return fs.statSync ( this.toString() ).isFile() ;
}
catch ( exc )
{
return false ;
}
} ;

/**
 * @return {boolean} true if path is a directory
 */
File.prototype.isDirectory = function()
{
try
{
return fs.statSync ( this.toString() ).isDirectory() ;
}
catch ( exc )
{
return false ;
}
} ;

/**
 * @return {string} resolved absolute path
 */
File.prototype.getAbsolutePath = function()
{
return fs.realpathSync ( this.toString() ) ;
} ;

/**
 * @return {File} absolute path as a File
 */
File.prototype.getAbsoluteFile = function()
{
const t1 = this.getAbsolutePath() ;
if ( t1 ) return new File ( t1 ) ;
} ;

/**
 * List directory entries, optionally filtered by glob pattern.
 * @param  {string} pattern  - optional glob-style filter
 * @return {string[]} array of full paths
 */
File.prototype.ls = function ( pattern )
{
return this._ls ( pattern ) ;
} ;

/**
 * List files only.
 * @param  {string} pattern  - optional glob-style filter
 * @return {string[]}
 */
File.prototype.lsFiles = function ( pattern )
{
return this._ls ( pattern, null, true ) ;
} ;

/**
 * List directories only.
 * @param  {string} pattern  - optional glob-style filter
 * @return {string[]}
 */
File.prototype.lsDirs = function ( pattern )
{
return this._ls ( pattern, null, false, true ) ;
} ;

/**
 * List entries matching a regular expression.
 * @param  {string|RegExp} pattern
 * @param  {boolean}       filesOnly
 * @param  {boolean}       dirsOnly
 * @return {string[]}
 */
File.prototype.lsRegExp = function ( pattern, filesOnly, dirsOnly )
{
const r = new RegExp ( pattern ) ;
return this._ls ( null, r, filesOnly, dirsOnly ) ;
} ;

/**
 * Returns true if the entry at fullPath matches the type filter.
 * @param  {string}  fullPath
 * @param  {boolean} filesOnly
 * @param  {boolean} dirsOnly
 * @return {boolean}
 */
File.prototype._matchesTypeFilter = function ( fullPath, filesOnly, dirsOnly )
{
if ( !filesOnly && !dirsOnly ) return true ;
try
{
const st = fs.statSync ( fullPath ) ;
if ( filesOnly ) return st.isFile() ;
if ( dirsOnly )  return st.isDirectory() ;
}
catch ( exc ) { return false ; }
} ;

File.prototype._ls = function ( pattern, regexp, filesOnly, dirsOnly )
{
if ( !this.isDirectory() ) throw new Error( "Not a directory: " + this ) ;
const entries = fs.readdirSync ( this.toString() ) ;
const list = [] ;
let r = null ;
if ( pattern )
{
const escaped = pattern.replace ( /\./g, "\\." ).replace ( /\*/g, ".*" ).replace ( /\?/g, "." ) ;
r = new RegExp ( escaped ) ;
}
else if ( regexp )
{
r = regexp ;
}
for ( const entry of entries )
{
if ( r && !r.test( entry ) ) continue ;
const fullPath = Path.join ( this.path, entry ) ;
if ( !this._matchesTypeFilter( fullPath, filesOnly, dirsOnly ) ) continue ;
list.push ( fullPath ) ;
}
return list ;
} ;

/**
 * Walk the directory tree, calling visitor methods for each node.
 * @param {object} visitor  - must implement visitDirectory(file) and visitFile(file)
 */
File.prototype.visit = function ( visitor )
{
if ( visitor.visitDirectory ( this ) )
{
this._visit ( this, visitor ) ;
}
} ;

File.prototype._visit = function ( thisFile, visitor )
{
const list = thisFile.ls() ;
if ( !list.length ) return ;

for ( let i = 0 ; i < list.length ; i++ )
{
const f = new File ( list[i] ) ;
if ( f.isDirectory() )
{
if ( visitor.visitDirectory ( f ) )
{
this._visit ( f, visitor ) ;
}
}
else
{
if ( !visitor.visitFile ( f ) ) break ;
}
}
} ;

/**
 * Rename / move the file.
 * @param {string|File} newName  - new path or File
 */
File.prototype.renameTo = function ( newName )
{
fs.renameSync ( this.path, newName instanceof File ? newName.toString() : newName ) ;
} ;

/**
 * Delete the file (silently ignores errors).
 */
File.prototype.remove = function()
{
try
{
fs.unlinkSync ( this.path ) ;
}
catch ( exc )
{
// ignore
}
} ;

/**
 * @return {object} parsed JSON content of the file
 */
File.prototype.getJSON = function()
{
return JSON.parse ( fs.readFileSync ( this.path, 'utf8' ) ) ;
} ;

File.prototype.mkdir = function ( mode )
{
this.mkdirs ( mode ) ;
} ;

File.prototype.mkdirs = function ( mode )
{
const mkdirp = require ( "mkdirp" ) ;
mkdirp.sync ( this.path ) ;
} ;

/**
 * Read a text file and return its lines as an array.
 * @return {string[]} array of non-empty lines
 */
File.prototype.getList = function()
{
try
{
return fs.readFileSync ( this.path, 'utf8' )
         .split ( /\r?\n/ )
         .filter ( line => line.length > 0 ) ;
}
catch ( exc )
{
return [] ;
}
} ;

module.exports = File ;
