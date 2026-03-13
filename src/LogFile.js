#!/usr/bin/env node

const Path = require ( "path" ) ;
const fs   = require ( "fs" ) ;
const util = require ( "util" ) ;
const T    = require ( "./Tango" ) ;

const SIZE_FACTORS = { M: 1_000_000, K: 1_000 } ;

/**
 * @constructor
 */
const LogFile = function()
{
  this._appName = "" ;
	this._SizedFile = false ;
	this._TimedFile = false ;

	this. _MaxSize  = 0 ;
	this. _CurSize  = 0 ;
	this. _MaxVersion = 0 ;

	this._MaxTime  = 0 ;
	this._LogFilePrefix = null ;
	this._LogFilePostfix = null ;
	this._TimedPerDATE = false ;
	this._TimedPerMONTH = false ;
	this._TimedPerHOUR = false ;

	this._fileName = null ;
	this._file     = null ;
	this._outputToFile = false ;

	this._isInitialized = false ;

  this._stdout = process.stdout ;
  this._out = this._stdout ;
  this.LogLevel =
  {
    LOG       : 0x00001000 ,
    EMERGENCY : 0x00000100 ,
    ALERT     : 0x00000080 ,
    CRITICAL  : 0x00000040 ,
    ERROR     : 0x00000020 ,
    WARNING   : 0x00000010 ,
    NOTICE    : 0x00000008 ,
    INFO      : 0x00000004 ,
    DEBUG     : 0x00000002 ,
    OFF       : 0x00000000
  };
  this._LEVEL = this.LogLevel.INFO ;
  this._LEVEL_NAME = "info" ;
  this._LogCallback = null ;
  this.LogLevelValueToName = {} ;
  for ( const key in this.LogLevel )
  {
    this.LogLevelValueToName["" + this.LogLevel[key]] = key ;
  }

};
LogFile.prototype.createInstance = function()
{
  const nl = new LogFile() ;
  return nl ;
};
/**
 * Description
 * @param {} loggerInterface
 */
LogFile.prototype.setLogger = function ( loggerInterface )
{
  const o =
  {
  //   emergency: function ( str ) {}
  // , alert: function ( str ) {}
  // , critical: function ( str ) {}
  // , error: function ( str ) {}
  // , warning: function ( str ) {}
  // , notice: function ( str ) {}
  // , info: function ( str ) {}
    debug: function ( str ) {}
  // , log: function ( str ) {}
  } ;
  const li = loggerInterface ;
  if ( typeof li.emergency === 'function' ) o.emergency = function ( str ) { li.emergency ( str ) } ;
  if ( typeof li.alert     === 'function' ) o.alert = function ( str ) { li.alert ( str ) } ;
  if ( typeof li.critical  === 'function' ) o.critical = function ( str ) { li.critical ( str ) } ;
  if ( typeof li.error     === 'function' ) o.error = function ( str ) { li.error ( str ) } ;
  if ( typeof li.warning   === 'function' ) o.warning = function ( str ) { li.warning ( str ) } ;
  if ( typeof li.notice    === 'function' ) o.notice = function ( str ) { li.notice ( str ) } ;
  if ( typeof li.info      === 'function' ) o.info = function ( str ) { li.info ( str ) } ;
  if ( typeof li.debug     === 'function' ) o.debug = function ( str ) { li.debug ( str ) } ;
  if ( typeof li.log       === 'function' ) o.log = function ( str ) { li.log ( str ) } ;

  if ( ! o.log ) o.log = o.info ;
  if ( ! o.emergency ) o.emergency = o.error ;
  if ( ! o.alert ) o.alert = o.error ;
  if ( ! o.critical ) o.critical = o.error ;
  if ( ! o.notice ) o.notice = o.info ;

  this._LogCallback = o ;
};
LogFile.prototype.isDEBUG = function()
{
  return this._LEVEL & this.LogLevel.DEBUG ;
};
LogFile.prototype._resolveAppName = function ()
{
  let appName = process.argv[1] ;
  if ( ! appName ) { appName = process.argv[0] ; }
  if ( appName )
  {
    appName = appName.replace ( /\\/g, "/" ) ;
    appName = appName.substring ( appName.lastIndexOf ( "/" ) + 1 ) ;
    if ( appName.endsWith ( ".js" ) || appName.endsWith ( ".exe" ) )
    {
      appName = appName.substring ( 0, appName.lastIndexOf ( "." ) ) ;
    }
  }
  else
  {
    appName = "NoName" ;
  }
  return appName ;
} ;
LogFile.prototype._parseSizeSpec = function ( strMaxSize, strMaxVersion )
{
  strMaxVersion = strMaxVersion.trim() ;
  strMaxSize    = strMaxSize.trim() ;
  const lastChar = strMaxSize.slice ( -1 ).toUpperCase() ;
  const factor   = SIZE_FACTORS[lastChar] || 1 ;
  if ( factor > 1 ) strMaxSize = strMaxSize.slice ( 0, -1 ) ;
  let maxSize = parseInt ( strMaxSize ) ;
  if ( isNaN ( maxSize ) )
  {
    return { maxSize: 0, maxVersion: 0 } ;
  }
  let maxVersion = parseInt ( strMaxVersion ) ;
  if ( isNaN ( maxVersion ) )
  {
    maxSize = 0 ;
  }
  maxSize *= factor ;
  return { maxSize, maxVersion } ;
} ;
LogFile.prototype._parseFileValue = function ( val, appName )
{
  if ( val.length > 0 && val.charAt ( 0 ) !== ':' )
  {
    if ( val.indexOf ( "%" ) >= 0 )
    {
      val = val.replace ( "%APPNAME%", appName ) ;
    }
    if ( val.indexOf ( "%" ) >= 0 )
    {
      val = T.resolve ( val ) ;
    }
    const posMaxSize    = val.indexOf ( ":max" ) ;
    const posMaxVersion = val.indexOf ( ":v" ) ;

    let posMaxSizeEq = -1 ;
    if ( posMaxSize > 0 ) posMaxSizeEq = val.indexOf ( '=', posMaxSize ) ;
    let posMaxVersionEq = -1 ;
    if ( posMaxVersion > 0 ) posMaxVersionEq = val.indexOf ( '=', posMaxVersion ) ;

    let strMaxSize    = null ;
    let strMaxVersion = null ;
    if ( posMaxSize > 0 && posMaxVersion > 0 )
    {
      if ( posMaxSize > posMaxVersion )
      {
        strMaxSize     = val.substring ( posMaxSizeEq+1 ) ;
        strMaxVersion  = val.substring ( posMaxVersionEq+1, posMaxSize ) ;
        this._fileName = val.substring ( 0, posMaxVersion ) ;
      }
      else
      {
        strMaxVersion  = val.substring ( posMaxVersionEq+1 ) ;
        strMaxSize     = val.substring ( posMaxSizeEq+1, posMaxVersion ) ;
        this._fileName = val.substring ( 0, posMaxSize ) ;
      }
    }
    else
    if ( posMaxSize > 0 )
    {
      strMaxSize     = val.substring ( posMaxSizeEq+1 ) ;
      strMaxVersion  = "2" ;
      this._fileName = val.substring ( 0, posMaxSize ) ;
    }
    else
    if ( posMaxVersion > 0 )
    {
      strMaxVersion = val.substring ( posMaxVersionEq+1 ) ;
      strMaxSize    = "1000000" ;
      this._fileName   = val.substring ( 0, posMaxVersion ) ;
    }
    if ( strMaxSize != null )
    {
      const parsed = this._parseSizeSpec ( strMaxSize, strMaxVersion ) ;
      this._MaxSize    = parsed.maxSize ;
      this._MaxVersion = parsed.maxVersion ;
    }
    else this._fileName = val ;
  }
  if ( this._MaxSize > 0 )
  {
    this._SizedFile = true ;
  }
  else
  {
    const VAL = val.toUpperCase() ;
    if ( VAL.indexOf ( "%DATE%" ) >= 0 )
    {
      this._TimedPerDATE = true ;
      const pos = VAL.indexOf ( "%DATE%" ) ;
      this._LogFilePrefix = val.substring ( 0, pos ) ;
      if ( val.length < pos + 6 + 1 ) this._LogFilePostfix = "" ;
      else this._LogFilePostfix = val.substring ( pos + 6 ) ;
      this._TimedFile = true ;
    }
    else
    if ( VAL.indexOf ( "%MONTH%" ) >= 0 )
    {
      this._TimedPerMONTH = true ;
      const pos = VAL.indexOf ( "%MONTH%" ) ;
      this._LogFilePrefix = val.substring ( 0, pos ) ;
      if ( val.length < pos + "%MONTH%".length + 1 ) this._LogFilePostfix = "" ;
      else this._LogFilePostfix = val.substring ( pos + 7 ) ;
      this._TimedFile = true ;
    }
    else
    if ( VAL.indexOf ( "%HOUR%" ) >= 0 )
    {
      this._TimedPerHOUR = true ;
      const pos = VAL.indexOf ( "%HOUR%" ) ;
      this._LogFilePrefix = val.substring ( 0, pos ) ;
      if ( val.length < pos + "%HOUR%".length + 1 ) this._LogFilePostfix = "" ;
      else this._LogFilePostfix = val.substring ( pos + 6 ) ;
      this._TimedFile = true ;
    }
  }
} ;
LogFile.prototype._parseLevelValue = function ( val )
{
  this._LEVEL = 0 ;
  let VAL = val.toUpperCase() ;
  if ( VAL === 'DBG' ) VAL = 'DEBUG' ;
  const level = this.LogLevel[VAL] ;
  if ( typeof level === 'undefined' )
  {
    this._LEVEL = this.LogLevel.NOTICE ;
    this._LEVEL_NAME = "notice" ;
  }
  else
  if ( level === 0 )
  {
    this._LEVEL = 0x00002000 ;
  }
  else
  {
    this._LEVEL = level ;
    this._LEVEL_NAME = val ;
  }
} ;
/**
 * Description
 * @param {} s
 */
LogFile.prototype.init = function ( s )
{
  if ( this._isInitialized ) return ;
  this._isInitialized = true ;
  const appName = this._resolveAppName() ;
  let tango_app_str = T.getProperty ( "tango." + appName ) ;
  const tango_env_str = T.getProperty ( "tango.env" ) ;
  if ( ! tango_app_str )
  {
    tango_app_str = tango_env_str ;
  }

  if ( ! s ) s = "" ;
  if ( tango_app_str ) s = s + "," + tango_app_str ;

  const str = s ;
  const initString = str ;
  let nv = str.split ( "," ) ;
  let i ;
  let fileFound = false ;
  for ( i = 0 ; i < nv.length ; i++ )
  {
    if ( nv[i].trim().startsWith ( "file" ) )
    {
      fileFound = true ; break ;
    }
  }
  if ( tango_app_str && ! fileFound )
  {
    tango_app_str += ",file=" + appName + ".log:max=1m:v=4" ;
    nv = tango_app_str.split ( "," ) ;
  }
  let redirectOutput = 0 ;
  this._redirect_TEE = false ;
  for ( i = 0 ; i < nv.length ; i++ )
  {
    let tag = nv[i] ;
    tag = tag.trim() ;
    const pos = tag.indexOf ( '=' ) ;
    if ( pos <= 0 ) continue ;
    const val = tag.substring ( pos + 1 ) ;

    if ( tag.startsWith ( "appl" ) )
    {
      this._appName = val ;
    }
    else
    if ( tag.startsWith ( "redirect" ) )
    {
      if ( val.indexOf ( "+" ) === val.length - 1 )
      {
        this._redirect_TEE = true ;
      }
      redirectOutput = parseInt ( val ) ;
      if ( isNaN ( redirectOutput ) ) redirectOutput = 3 ;
    }
    else
    if ( tag.startsWith ( "file" ) )
    {
      this._parseFileValue ( val, appName ) ;
    }
    else
    if ( tag.startsWith ( "class" ) )
    {
    }
    else
    if ( tag.startsWith ( "level" ) )
    {
      this._parseLevelValue ( val ) ;
    }
  }
  if ( ! this._appName )
  {
  	this._appName = appName ;
  }
  if ( this._fileName != null )
  {
    this._fileName = this._fileName.trim() ;
    this._fileName = Path.normalize ( this._fileName ) ;
    if ( this._fileName.length === 0 ) this._fileName = this._appName ;
    if ( this._fileName.indexOf ( '.' ) < 0 ) this._fileName += ".log" ;
    this._outputToFile = true ;
  }
  if ( redirectOutput )
  {
    this.redirectOutput ( redirectOutput ) ;
  }
  if ( this._LEVEL & this.DEBUG )
  {
    this._writeToBuffer ( "Application '" + this._appName + "' initialized with: " + initString + "\n", true ) ;
  }
} ;
/**
 * Description
 * @param {} level
 */
LogFile.prototype.setLevel = function ( level )
{
  for ( const n in this.LogLevel )
  {
    if ( this.LogLevel[n] === level )
    {
      this._LEVEL_NAME = n ;
      this._LEVEL = level ;
    }
  }
};
/**
 * Description
 * @return MemberExpression
 */
LogFile.prototype.getLevel = function()
{
  return this._LEVEL ;
};
/**
 * Description
 * @return MemberExpression
 */
LogFile.prototype.getLevelName = function()
{
  return this._LEVEL_NAME ;
};
LogFile.prototype._writeToBuffer = function ( s, printTime, ln, type )
{
  this._writeToOutputBuffer ( s, printTime, ln, type ) ;
};
LogFile.prototype._writeToOutputBuffer = function ( s
                                                  , printTime 
                                                  , ln
                                                  , type
                                                  )
{
  if ( this._outputToFile )
  {
    if ( this._SizedFile || this._TimedFile )
    {
      if ( this._file == null )
      {
        this.openNewFileIntern() ;
      }
      else
      {
        if ( this._SizedFile && this._CurSize > this._MaxSize )
        {
          this.openNewFileIntern() ;
        }
        else
        if ( this._TimedFile && new Date().getTime() > this._MaxTime )
        {
          this.openNewFileIntern() ;
        }
      }
    }
    else
    {
      if ( this._file == null )
      {
        this._file = new File ( this._fileName ) ;
        try
        {
          this._out = this._file.getWriteStream() ;
        }
        catch ( exc )
        {
          this._out = this._stdout ;
        }
      }
    }
  }
  let dateLen = 0 ;
  if ( printTime )
  {
    const ss = this.getDatePrefix() ;
    this._out.write ( ss ) ;
    dateLen = ss.length ;
  }
  if ( type )
  {
    this._out.write ( type + " " ) ;
    dateLen += type.length ;
  }
  if ( s instanceof Error )
  {
    const ttt = s.toString() ;
    let tt = util.inspect ( s.stack ) ;
    tt = tt.split ( "\\n" ) ;
    if ( tt.length > 0 )
    {
      tt.splice ( 0, 1 ) ;
    }
    if ( tt.length )
    {
      s = ttt + "\n" + tt.join ( "\n" ) ;
    }
    else
    {
      s = ttt ;
    }
    ln = true ;
  }
  if ( typeof s === 'object' )
  {
    s = util.inspect ( s, { showHidden: false, depth: null } )
  }
  this._out.write ( s ) ;
  if ( ln ) this._out.write ( "\n" ) ;
  if ( s != null ) this._CurSize += dateLen + s.length + (ln ? 1 : 0) ;
  else             this._CurSize += dateLen + (ln ? 1 : 0) ;
  if ( this._isRedirected && this._redirect_TEE )
  {
    process.stdout.write ( s ) ;
    if ( ln ) process.stdout.write ( "\n" ) ;
  }
};
/**
 * Description
 * @return BinaryExpression
 */
LogFile.prototype.getDatePrefix = function()
{
  const d = new Date() ;
  // return "[" + T.formatDate ( d, "yyyy-MM-ddTHH:mm:ss.SSS" ) + "]" ;
  return "[" + d.toRFC3339String() + "]" ;
};
/**
 * Description
 */
LogFile.prototype.openNewFile = function()
{
  if ( this._outputToFile )
  {
    if ( this._SizedFile || this._TimedFile )
    {
      this.openNewFileIntern() ;
    }
  }
};
LogFile.prototype.getCurrentLogFileName = function()
{
  return "" + this._file ;
};
LogFile.prototype.getCurrentLogDirectory = function()
{
  return this._file.getParent() ;
};
/**
 * Description
 */
LogFile.prototype.openNewFileIntern = function()
{
  if ( this._out !== this._stdout )
  {
    try { this._out.end() ; }
    catch ( exc ) { console.log ( exc ) ; }
  }
  this._out = this._stdout ;
  this._file = null ;

  if ( this._TimedFile )
  {
    // roundDownToDay
    let m = new Date().getTime() ;
    m /= 1000 ;
    m *= 1000 ;

    let d = new Date ( m ) ;
    let d2 ;
  	let sdf = "yyyy-MM-dd" ;
    if ( this._TimedPerMONTH )
    {
    	d = this._roundDownToMonth ( d ) ;
      d2 = this._addMonth ( d, 1 ) ;
    }
    else
    if ( this._TimedPerDATE )
    {
    	d = this._roundDownToDay ( d ) ;
      d2 = this._addDay ( d, 1 ) ;
    }
    else
    if ( this._TimedPerHOUR )
    {
      sdf = "yyyy-MM-ddTHHmmss" ;
	    d.setMinutes ( 0 ) ;
  	  d.setSeconds ( 0 ) ;
    	d.setMilliseconds ( 0 ) ;
      d2 = new Date ( d.getTime() + 3600 ) ;
    }

    this._MaxTime = d2.getTime() ;

    const s = T.formatDate ( d, sdf ) ;

    this._file = new File ( this._LogFilePrefix + s + this._LogFilePostfix ) ;
    try
    {
      if ( this._file.exists() )
      {
	      this._out = this._file.getWriteStream ( "", "a" ) ;
      }
      else
      {
	      this._out = this._file.getWriteStream() ;
      }
    }
    catch ( exc )
    {
      this._outputToFile = false ;
      this._file = null ;
      this._out = this._stdout
    }
  }
  else
  if ( this._SizedFile )
  {
    const toBeRemoved = new File ( this._fileName + "_" + this._MaxVersion ) ;
    toBeRemoved.remove() ;
    for ( let i = this._MaxVersion - 1 ; i > 0 ; i-- )
    {
      const from = new File ( this._fileName + "_" + i ) ;
      const to   = new File ( this._fileName + "_" + ( i + 1 ) ) ;
      try { from.renameTo ( to ) ; }
      catch ( exc ) { }
    }
    this._file = new File ( this._fileName + "_1" ) ;
    this._CurSize = 0 ;
    try
    {
	    this._out = this._file.getWriteStream() ;
    }
    catch ( exc )
    {
      this._outputToFile = false ;
      this._file = null ;
      this._out = this._stdout ;
    }
  }
};
LogFile.prototype._roundDownToMonth = function ( date )
{
  date = new Date ( date.getTime() ) ;
  date.setDate ( 1 ) ;
  date.setHours ( 0 ) ;
  date.setMinutes ( 0 ) ;
  date.setSeconds ( 0 ) ;
  date.setMilliseconds ( 0 ) ;
  return date ;
};
LogFile.prototype._roundDownToDay = function ( date )
{
  const m = date.getTime() ;
  const d = new Date ( m ) ;
  d.setHours ( 0 ) ;
  d.setMinutes ( 0 ) ;
  d.setSeconds ( 0 ) ;
  d.setMilliseconds ( 0 ) ;
  return d ;
};
LogFile.prototype._addMonth = function ( date, nMonth )
{
  let day = date.getDate() ;
  let month = date.getMonth() ;
  let year = date.getFullYear() ;

  let factor = 1 ;
  if ( nMonth < 0 ) factor = -1 ;
  nMonth = Math.abs ( nMonth ) ;
  const dmonth = nMonth % 12 ;
  const dyear = Math.floor ( nMonth / 12 ) ;

  year = factor * dyear + year ;

  month = factor * dmonth + month ;

  if ( month < 0 )
  {
    month += 12 ;
    year-- ;
  }
  if ( month >= 12 )
  {
    month -= 12 ;
    year++ ;
  }
  const d = new Date ( date.getTime() ) ;
  d.setDate ( 1 ) ;
  d.setFullYear ( year ) ;
  d.setMonth ( month ) ;
  const maxDays = this.getMaxDays ( year, month ) ;
  if ( day > maxDays ) day = maxDays ;
  d.setDate ( day ) ;
  return d ;
};
LogFile.prototype._addDay = function ( date, nDay )
{
  let millis = date.getTime() ;
  millis += nDay * 24 * 60 * 60 * 1000 ;
  let newDate = new Date ( millis ) ;
  if ( date.getTimezoneOffset() !== newDate.getTimezoneOffset() )
  {
    millis += - ( date.getTimezoneOffset() - newDate.getTimezoneOffset() ) * 60 * 1000 ;
    newDate = new Date ( millis ) ;
  }
  return newDate ;
};

/**
 * Description
 * @param {} str
 */
LogFile.prototype.debug = function ( str )
{
	if ( ! this._isInitialized ) this.init() ;
	if ( this._LEVEL > this.LogLevel.DEBUG ) return ;
  if ( this._LogCallback != null ) { this._LogCallback.debug ( str ) ; return ; }
  let t = T.where ( 1 ) ;
  t = t.replace ( /\\/g, "/") ;
  let pos1 = t.indexOf ( "(" ) ;
  let fname = "" ;
  if ( pos1 >= 0 )
  {
    fname = t.substring ( 0, pos1 ).trim() ;
    if ( fname.indexOf ( "at ") === 0 )
    {
      fname = fname.substring ( 3 ) ;
    }
    const pos2 = t.indexOf ( ")", pos1 ) ;
    t = t.substring ( pos1 + 1, pos2 ) ;
    pos1 = t.lastIndexOf ( "/" ) ;
    if ( pos1 >= 0 )
    {
      t = t.substring ( pos1 + 1 ) ;
    }
  }
  this._writeToBuffer ( str, true, true, "[DEBUG][" + t + " (" + fname + "())]" ) ;
} ;
['info', 'notice', 'warning', 'error', 'critical', 'alert', 'emergency'].forEach ( function ( level )
{
  LogFile.prototype[level] = function ( str )
  {
    if ( ! this._isInitialized ) this.init() ;
    if ( this._LEVEL > this.LogLevel[level.toUpperCase()] ) return ;
    if ( this._LogCallback != null ) { this._LogCallback[level] ( str ) ; return ; }
    this._writeToBuffer ( str, true, true, '[' + level.toUpperCase() + ']' ) ;
  } ;
} ) ;
/**
 * Description
 * @param {} str
 */
LogFile.prototype.print = function ( str )
{
  this._writeToBuffer ( str, true, false, "" ) ;
} ;
LogFile.prototype.eol = function ( str )
{
  this._writeToBuffer ( str, false, true, "" ) ;
} ;

/**
 * Description
 * @param {} str
 */
LogFile.prototype.log = function ( str )
{
	if ( ! this._isInitialized ) this.init() ;
	if ( ! this._LEVEL ) return ;
  if ( this._LogCallback != null ) { this._LogCallback.log ( str ) ; return ; }
  this._writeToBuffer ( str, true ) ;
};
/**
 * Description
 * @param {} str
 */
LogFile.prototype.logln = function ( str )
{
  if ( ! this._isInitialized ) this.init() ;
  if ( ! this._LEVEL ) return ;
  if ( this._LogCallback != null ) { this._LogCallback.log ( str ) ; return ; }
  this._writeToBuffer ( str, true, true ) ;
};
/**
 * Description
 */
LogFile.prototype.flush = function()
{
	if ( this._out !== this._stdout )
	{
		try
    {
      this._out.end() ;
      this._out = this._stdout ;
      this.unredirectOutput() ;
    }
    catch ( exc )
    {
      console.log ( exc ) ;
    }
    this._outputToFile = false ;
    this._file = null ;
  }
};
/**
 * Description
 * @param {} channelFlags
 */
LogFile.prototype.redirectOutput = function ( channelFlags )
{
  if ( ! this._outputToFile ) return ;
  if ( ! channelFlags )
  {
    channelFlags = 3 ;
  }
  this._isRedirected = true ;
  const thiz = this ;
  if ( channelFlags & 1 )
  {
    if ( ! this._oldout )
    {
      this.old_console_log = console.log ;
      this.old_console_info = console.info ;
      this.old_console_warn = console.warn ;
      this.old_console_error = console.error ;
      /**
       * Description
       */
      console.log = function()
      {
        if ( thiz._redirect_TEE ) thiz.old_console_log ( util.format.apply ( console, arguments ) ) ;
        thiz.log ( util.format.apply ( console, arguments ) + "\n");
      };
      /**
       * Description
       */
      console.error = function()
      {
        if ( thiz._redirect_TEE ) thiz.old_console_error ( util.format.apply ( console, arguments ) ) ;
        thiz.error ( util.format.apply ( console, arguments ) + "\n");
      };
      /**
       * Description
       */
      console.info = function()
      {
        if ( thiz._redirect_TEE ) thiz.old_console_info ( util.format.apply ( console, arguments ) ) ;
        thiz.info ( util.format.apply ( console, arguments ) + "\n");
      };
      /**
       * Description
       */
      console.warn = function()
      {
        if ( thiz._redirect_TEE ) thiz.old_console_warn ( util.format.apply ( console, arguments ) ) ;
        thiz.warning ( util.format.apply ( console, arguments ) + "\n");
      };
      this._oldout = process.stdout;
      process.__defineGetter__("stdout", function()
      {
        return thiz._out;
      });
    }
  }
  if ( channelFlags & 2 )
  {
    if ( ! this._olderr )
    {
      this._olderr = process.stderr ;
      process.__defineGetter__("stderr", function()
      {
        return thiz._out;
      });
    }
  }
};
/**
 * Description
 * @param {} channelFlags
 */
LogFile.prototype.unredirectOutput = function ( channelFlags )
{
  if ( ! channelFlags )
  {
    channelFlags = 3 ;
  }
  this._isRedirected = false ;
  if ( channelFlags & 1 )
  {
    if ( this._oldout )
    {
      if ( this.old_console_log )
      {
        console.log = this.old_console_log ;
        console.info = this.old_console_info ;
        console.warn = this.old_console_warn ;
        console.error = this.old_console_error ;
        this.old_console_log = null ;
        this.old_console_info = null ;
        this.old_console_error = null ;
        this.old_console_warn = null ;
      }
      const oout = this._oldout ;
      this._oldout = null ;
      process.__defineGetter__("stdout", function()
      {
        return oout ;
      });
    }
  }
  if ( channelFlags & 2 )
  {
    if ( this._olderr )
    {
      const thiz = this ;
      const oerr = this._olderr ;
      this._olderr = null ;
      process.__defineGetter__("stderr", function()
      {
        return oerr ;
      });
    }
  }
};
const File = function ( path, name )
{
  if ( path instanceof File )
  {
    path = path.toString() ;
  }
  this.path = path ;
  if ( name )
  {
    this.path += "/" + name ;
  }
  if ( ! this.path )
  {
    this.path = process.cwd() ;
  }
  this.path = Path.normalize ( this.path ) ;
};
File.prototype.toString = function()
{
  return this.path ;
};
File.prototype.getWriteStream = function ( enc, mode )
{
  if ( ! enc && enc !== null ) enc = "utf8" ;
  if ( !enc ) enc = null ;
  if ( mode )
  {
    return fs.createWriteStream ( this.path, { encoding: enc, flags: mode } ) ;
  }
  return fs.createWriteStream ( this.path, { encoding: enc } ) ;
};
File.prototype.exists = function()
{
  try
  {
    const st = fs.statSync ( this.toString() ) ;
    return true ;
  }
  catch ( exc )
  {
    return false ;
  }
};
File.prototype.remove = function()
{
  try
  {
    fs.unlinkSync ( this.path ) ;
  }
  catch ( exc )
  {
    // console.log ( exc ) ;
  }
};
File.prototype.renameTo = function ( newName )
{
  if ( newName instanceof File )
  {
    fs.renameSync ( this.path, newName.toString() ) ;
  }
  else
  {
    fs.renameSync ( this.path, newName ) ;
  }
};
File.prototype.getParent = function ()
{
  return path.dirname ( this.path ) ;
};

if ( typeof org === 'undefined' ) org = {} ;
if ( typeof org.gessinger === 'undefined' ) org.gessinger = {} ;
if ( typeof org.gessinger.tangojs === 'undefined' ) org.gessinger.tangojs = {} ;

if ( ! org.gessinger.tangojs.LogFile )
{
  org.gessinger.tangojs.LogFile = new LogFile() ;
}
module.exports = org.gessinger.tangojs.LogFile ;
