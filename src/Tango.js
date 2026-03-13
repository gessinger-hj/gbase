const util = require  ( "util" ) ;
const path = require  ( "path" ) ;
const tangoDate = require ( './tango-date' ) ;
const tangoConfig = require ( './tango-config' ) ;
const tangoSerialize = require ( './tango-serialize' ) ;
if ( ! String.prototype.contains )
{
  /*
   * Description
   * @param {} needle
   * @return BinaryExpression
   */
  String.prototype.contains = function ( needle )
  {
    if ( ! needle ) return false ;
    return this.indexOf ( needle ) >= 0 ;
  } ;
}
if ( ! String.prototype.startsWith )
{
  /*
   * Description
   * @param {} needle
   * @return BinaryExpression
   */
  String.prototype.startsWith = function ( needle )
  {
    if ( ! needle ) return false ;
    return this.indexOf ( needle ) == 0 ;
  } ;
}
if ( ! String.prototype.endsWith )
{
  /*
   * Description
   * @param {} needle
   * @return Literal
   */
  String.prototype.endsWith = function ( needle )
  {
    if ( ! needle ) return false ;
    var pos = this.indexOf ( needle ) ;
    if ( pos < 0 ) return false ;
    if ( this.length - needle.length == pos ) return true ;
    return false ;
  };
}
if ( ! Array.remove )
{
  Array.prototype.remove = function ( element )
  {
    var length = this.length ;
    if ( typeof ( element ) == 'number' )
    {
      var index = Math.floor ( element ) ;
      if ( index < 0 ) return null ;
      if ( index >= length ) return null ;
      var obj = this[index] ;
      this.splice ( index, 1 ) ;
      return obj ;
    }
    var i = this.indexOf ( element ) ;
    if ( i < 0 ) return null ;
    this.splice ( i, 1 ) ;
    return element ;
  } ;
}

/**
 * @constructor
 * Description
 */
const TangoClass = function()
{
  this.jsClassName = "TangoClass" ;
};
/**
 * Description
 * @return BinaryExpression
 */
TangoClass.prototype.toString = function ( value )
{
  if ( typeof value === 'undefined' )
  {
    return "(" + this.jsClassName + ")" ;
  }
  if ( value instanceof Error )
  {
    if ( util.isError ( value ) )
    {
      const str = value.toString() ;
      let stackTrace = util.inspect ( value.stack ) ;
      stackTrace = stackTrace.split ( "\\n" ) ;
      if ( stackTrace.length > 0 )
      {
        stackTrace.splice ( 0, 1 ) ;
      }
      if ( stackTrace.length )
      {
        str += "\n" + stackTrace.join ( "\n" ) ;
      }
      return str ;
    }
  }
  else
  if ( typeof value === 'object' )
  {
    return util.inspect ( value, { showHidden: false, depth: null } ) ;
  }
  return value ;
};
/**
 * Description
 * @param {} args
 * @return Literal
 */
TangoClass.prototype.isArguments = function ( args )
{
  if ( args === null ) return false;
  if ( typeof args !== 'object' ) return false;
  if ( typeof args.callee !== 'function' ) return false;
  if ( typeof args.length !== 'number' ) return false;
  if ( args.constructor !== Object ) return false;
  return true;
};
/**
 * Description
 * @param {} a
 * @return LogicalExpression
 */
TangoClass.prototype.isObject = function (a) { return a && typeof a === 'object'; } ;

/**
 * Description
 * @param {} a
 * @return LogicalExpression
 */
TangoClass.prototype.isArray = function (a) { return this.isObject(a) && a.constructor === Array; } ;
/**
 * Description
 * @param {} a
 * @return LogicalExpression
 */
TangoClass.prototype.isDate = function (a) { return this.isObject(a) && a.constructor === Date; } ;

/**
 * Description
 * @param {} thiz
 * @param {} parentClass
 */
TangoClass.prototype.initSuper = function ( thiz, parentClass )
{
  // thiz._super_ = parentClass.prototype ;
  // Apply parent's constructor to this object
  if( arguments.length > 2 )
  {
    // Note: 'arguments' is an Object, not an Array
    parentClass.apply ( thiz, Array.prototype.slice.call( arguments, 2 ) ) ;
  }
  else
  {
    parentClass.call ( thiz ) ;
  }
};
/**
 * Description
 * @param {} clazz
 * @param {} parentClazz
 */
TangoClass.prototype.inherits = function ( clazz, parentClazz )
{
  clazz.prototype = Object.create ( parentClazz.prototype ) ;
  clazz.prototype.constructor = this;
};

/**
 * Description
 * @param {} from
 * @param {} to
 */
TangoClass.prototype.mixin = function ( from, to )
{
  for ( const key in from )
  {
    if ( ! from.hasOwnProperty (key) ) continue ;
    if ( to.hasOwnProperty ( key ) ) continue ;
    if ( from[key] && typeof ( from[key] ) === 'object' && typeof ( from[key].create ) === 'function' )
    {
      to[key] = from[key].create.call() ;
      continue ;
    }
    to[key] = from[key] ;
  }
};
/**
 * Description
 * @param {} obj
 * @param {} name
 * @param {} a
 */
TangoClass.prototype.callSuper = function ( obj, name, a )
{
	if  ( ! obj ) return ;
	if  ( ! name ) return ;
	let proto = Object.getPrototypeOf  ( obj ) ;
	while ( proto )
	{
		proto = Object.getPrototypeOf  ( proto ) ;
		if ( ! proto ) break ;
		if ( typeof ( proto[name] ) === 'function' )
		{
			if ( ! a )
			{
				proto[name].call ( obj ) ;
			}
			else
			if ( this.isArguments ( a ) )
			{
				proto[name].apply ( obj, a ) ;
			}
			else
			if ( this.isArray ( a ) )
			{
				proto[name].call ( obj, a ) ;
			}
			else
			{
				const aa = [ a ] ;
				proto[name].call ( obj, aa ) ;
			}
			break ;
		}
	}
};
let hasStacks = false;
try {
    throw new Error();
} catch (e) {
    hasStacks = !!e.stack;
}

/**
 * Description
 * @param {} str
 */
TangoClass.prototype.lwhere = function ( str )
{
  if (!hasStacks) {
      return;
  }
  try
  {
    throw new Error();
  }
  catch (e)
  {
    const lines = e.stack.split ("\n") ;
    let firstLine = lines[0].indexOf("@") > 0 ? lines[1] : lines[2];
    firstLine = firstLine.trim() ;
    if ( firstLine.indexOf ( "at " ) === 0 ) firstLine = firstLine.substring ( 3 ) ;
    const p1 = firstLine.lastIndexOf ( "(" ) ;
    const p2 = firstLine.indexOf ( ")", p1 ) ;
    if ( p1 >= 0 && p2 >= 0 && p2 > p1 )
    {
      let p_slash = firstLine.lastIndexOf ( "/", p2 ) ;
      if ( p_slash < 0 )
      {
        p_slash = firstLine.lastIndexOf ( "\\", p1 ) ;
      }
      if ( p_slash > p1 && p_slash < p2 )
      {
        firstLine = firstLine.substring ( 0, p1+1 ) + firstLine.substring ( p_slash + 1 ) ;
      }
    }
    if ( str )
    {
      console.log ( str + ": " + firstLine ) ;
    }
    else
    {
      console.log ( firstLine ) ;
    }
  }
}
/**
 * Description
 * @param {} indexOfLine
 */
TangoClass.prototype.where = function ( indexOfLine )
{
  if (!hasStacks) {
      return;
  }
  if ( ! indexOfLine ) indexOfLine = 0 ;
  try
  {
    throw new Error();
  }
  catch (e)
  {
    const lines = e.stack.split ("\n") ;
    let firstLine = lines[0].indexOf("@") > 0 ? lines[indexOfLine+1] : lines[indexOfLine+2];
    if ( firstLine.indexOf ( "at " ) === 0 ) firstLine = firstLine.substring ( 3 ) ;
    return firstLine ;
  }
}
/**
 * Description
 * @param {} iterable
 * @return results
 */
TangoClass.prototype.toArray = function (iterable)
{
  if ( !iterable ) return []; 
  if (iterable.toArray)
  {
    return iterable.toArray();
  }
  const results = [];
  for ( let i = 0 ; i < iterable.length ; i++ )
  {
    results.push(iterable[i]);
  }     
  return results;
};
/**
 * Description
 * @param {} name
 * @param {} value
 */
TangoClass.prototype.setProperty = tangoConfig.setProperty ;
TangoClass.prototype.getProperty = tangoConfig.getProperty ;
TangoClass.prototype.getBool = tangoConfig.getBool ;
TangoClass.prototype.getInt = tangoConfig.getInt ;
/**
 * Description
 * @param {} object
 */
TangoClass.prototype.log = function ( object )
{
  if ( util.isError ( object ) )
  {
    const ttt = object.toString() ;
    let tt = util.inspect ( object.stack ) ;
    tt = tt.split ( "\\n" ) ;
    if ( tt.length > 0 )
    {
      tt.splice ( 0, 1 ) ;
    }
    if ( tt.length )
    {
      object = ttt + "\n" + tt.join ( "\n" ) ;
    }
    else
    {
      object = ttt ;
    }
    console.log ( object ) ;
    return ;
  }
  console.log ( util.inspect ( object, { showHidden: false, depth: null } ) ) ;
};
/**
 * Description
 * @return __dirname
 */
TangoClass.prototype.getConfigPath = function()
{
  return __dirname ;
};
/**
 * Description
 * @param {} str
 * @return list
 */
TangoClass.prototype.splitJSONObjects = tangoSerialize.splitJSONObjects ;
TangoClass.prototype.serialize = tangoSerialize.serialize ;
TangoClass.prototype.deepDeserializeClass = tangoSerialize.deepDeserializeClass ;
TangoClass.prototype.deserialize = tangoSerialize.deserialize ;
/**
 * Resolves a variable name to its value from the map, process args, or env.
 * Handles the special HOME variable with Windows fallback.
 * @param {string} name variable name
 * @param {Object} map optional key-value map
 * @param {string} delimiter delimiter in use (for recursive resolution)
 * @return {string|null} resolved value or null
 */
TangoClass.prototype._resolveVarName = function ( name, map, delimiter )
{
  let v = null ;
  if ( map ) v = map[name] ;
  if ( typeof v !== 'string' )
  {
    v = this.getProperty ( name ) ;
  }
  if ( v && v.indexOf ( delimiter === '{' ? "${" : delimiter ) >= 0 )
  {
    v = this.resolve ( v, map, delimiter ) ;
  }
  if ( name === 'HOME' )
  {
    if ( typeof v === 'string' )
    {
      const fs = require ( "fs" ) ;
      if ( ! fs.existsSync ( v ) ) v = null ;
    }
    if ( typeof v !== 'string' )
    {
      const hp = this.getProperty ( "HOMEPATH" ) ;
      const hd = this.getProperty ( "HOMEDRIVE" ) ;
      if ( hp && hd ) v = hd + hp ;
    }
  }
  return typeof v === 'string' ? v : null ;
} ;
/**
 * Resolves ${…} brace-style variable references in src.
 * @param {string} src
 * @param {Object} map
 * @return {string}
 */
TangoClass.prototype._resolveDelimiterBrace = function ( src, map )
{
  let tgt = "" ;
  for ( let i = 0 ; i < src.length ; i++ )
  {
    const c = src.charAt ( i ) ;
    if ( c === '$' && src.length > i && src.charAt ( i + 1 ) === '{' )
    {
      let sb2 = "" ;
      let pCount = 1 ;
      let found = false ;
      let lastWasBackSlash = false ;
      let j ;
      for ( j = i + 2 ; j < src.length ; j++ )
      {
        const cc = src.charAt ( j ) ;
        if ( cc === '{' )
        {
          if ( ! lastWasBackSlash ) pCount++ ;
          lastWasBackSlash = false ;
        }
        else if ( cc === '}' )
        {
          if ( ! lastWasBackSlash ) pCount-- ;
          lastWasBackSlash = false ;
        }
        else
        {
          if ( lastWasBackSlash ) sb2 += "\\" ;
          lastWasBackSlash = false ;
        }
        if ( pCount === 0 )
        {
          found = true ;
          i = j ;
          break ;
        }
        sb2 += cc ;
        if ( cc === '\\' ) lastWasBackSlash = true ;
      }
      if ( ! found )
      {
        tgt += c ;
        continue ;
      }
      const v = this._resolveVarName ( sb2, map, '{' ) ;
      tgt += v !== null ? v : "${" + sb2 + "}" ;
    }
    else
    {
      tgt += c ;
    }
  }
  return tgt ;
} ;
/**
 * Resolves %…% percent-style variable references in src.
 * @param {string} src
 * @param {Object} map
 * @param {string} delimiter
 * @return {string}
 */
TangoClass.prototype._resolveDelimiterPercent = function ( src, map, delimiter )
{
  let tgt = "" ;
  for ( let i = 0 ; i < src.length ; i++ )
  {
    const c = src.charAt ( i ) ;
    if ( c === delimiter )
    {
      const j = src.indexOf ( delimiter, i + 1 ) ;
      if ( j > 0 )
      {
        const name = src.substring ( i + 1, j ) ;
        i = j ;
        const v = this._resolveVarName ( name, map, delimiter ) ;
        if ( v !== null )
        {
          tgt += v ;
        }
        else
        {
          tgt += delimiter + name ;
          i-- ;
        }
      }
      else
      {
        tgt += c ;
      }
    }
    else
    {
      tgt += c ;
    }
  }
  return tgt ;
} ;
/**
 * @param {string} src string to be resolved
 * @param {Object} map optional key-value override map
 * @param {string} delimiter optional delimiter (auto-detected if omitted)
 * @return {string} src with environment-variable references resolved
 */
TangoClass.prototype.resolve = function ( src, map, delimiter )
{
  if ( ! src || src.length === 0 ) return src ;
  if ( ! delimiter )
  {
    delimiter = src.indexOf ( "${" ) >= 0 ? '{' : '%' ;
  }
  if ( src.indexOf ( delimiter ) < 0 ) return src ;

  if ( delimiter === '{' )
  {
    return this._resolveDelimiterBrace ( src, map ) ;
  }
  return this._resolveDelimiterPercent ( src, map, delimiter ) ;
}
TangoClass.prototype.isWindows = function()
{
  return path.sep === '\\' ;
};
TangoClass.prototype.isUnix = function()
{
  return path.sep === '/' ;
};
TangoClass.prototype.getUSERNAME = function()
{
  if ( this.isWindows() )
  {
    // USERPROFILE=C:\Users\<user-name>
    return process.env["USERNAME"] ;
  }
  else
  {
    return process.env["LOGNAME"] ;
  }
};
TangoClass.prototype.formatDate = tangoDate.formatDate ;
TangoClass.prototype._LZ = tangoDate._LZ ;
TangoClass.prototype._LZ2 = tangoDate._LZ2 ;
TangoClass.prototype.toRFC3339String = tangoDate.toRFC3339String ;
TangoClass.prototype._MLZ = function (x)
{
  if ( x === "" ) return 0 ;
  if ( x === "0" ) return 0 ;
  if ( x === "00" ) return 0 ;
  let i = 0 ;
  let rc = "" ;
  let found = false ;
  for ( i = 0 ; i < x.length ; i++ )
  {
    if ( ! found && x.charAt ( i ) === '0' ) continue ;
    found = true ;
    rc += x.charAt ( i ) ;
  }
  return rc ;
};
/**
 * { function_description }
 *
 * @method     toRFC3339String
 * @param      {Date}  date    date to be stringified
 * @return     {string}  date as string in the given format
 */
TangoClass.prototype.visit = function ( obj, visitor )
{
  if ( ! obj ) return ;

  let rc, i ;
  if ( Array.isArray ( obj ) )
  {
    for ( i = 0 ; i < obj.length ; i++ )
    {
      if ( typeof obj[i] !== 'object' ) continue ;
      if ( visitor.call ( null, obj[i] ) === false ) continue ;
      if ( this.visit ( obj[i], visitor ) === false ) return false ;
    }
  }
  else
  if ( this.isObject ( obj ) )
  {
    for ( const key in obj )
    {
      if ( typeof obj[key] !== 'object' ) continue ;
      if ( ! obj.hasOwnProperty ( key ) ) continue ;
      if ( obj[key] === null ) continue ;
      if ( visitor.call ( null, obj[key] ) === false ) continue ;
      if ( this.visit ( obj[key], visitor ) === false ) return false ;
    }    
  }
};
TangoClass.prototype.getLocalNetworkAddresses = function()
{
  if ( this.networkAddresses )
  {
    return this.networkAddresses ;
  }
  const os = require ( "os" ) ;
  const networkInterfaces = os.networkInterfaces() ;
  this.networkAddresses = {} ;
  for ( const kk in networkInterfaces )
  {
    const niList = networkInterfaces[kk]
    for ( let i = 0 ; i < niList.length ; i++ )
    {
      this.networkAddresses[niList[i]["address"]] = true ;
    }
  }
  return this.networkAddresses ;
};
TangoClass.prototype.isLocalHost = function ( name, callback )
{
  const na = this.getLocalNetworkAddresses() ;

  const dns = require ( "dns" ) ;
  dns.lookup ( name, function ( err, p )
  {
    if ( err )
    {
      callback ( err, false ) ;
      return ;
    }
    let answer = !!na[p];
    if ( ! answer && p.startsWith ( "127.0" ) ) // ubuntu / debian: 127.0.1.1
    {
      answer = true ;
    }
    callback ( err, answer ) ;
  });
};
TangoClass.prototype.findService = function ( serviceParameter, callback )
{
  const Bonjour = require ( 'bonjour' ) ;

  if ( ! serviceParameter ) serviceParameter = {} ;
  if ( ! serviceParameter.type ) serviceParameter.type = 'gepard' ;
  const thiz = this ;
  let bonjour = new Bonjour()

  let browser = bonjour.find ( { type: serviceParameter.type }, function cb_find ( service )
  {
    if ( service.txt.topics )
    {
      service.topics = service.txt.topics.split ( ',' ) ;
    }
    else
    {
      service.topics = [] ;
    }
    if ( service.txt.channels )
    {
      service.channels = service.txt.channels.split ( ',' ) ;
    }
    else
    {
      service.channels = [] ;
    }
    
    const rc = callback ( service ) ;
    if ( rc === true )
    {
      browser.stop() ;
      bonjour.destroy() ;
      browser = null ;
      bonjour = null ;
    }
  } ) ;

  if ( serviceParameter.timeout > 100 )
  {
    setTimeout ( function ()
    {
      if ( ! browser )
      {
        return ;
      }
      browser.stop() ;
      bonjour.destroy() ;
      browser = null ;
      bonjour = null ;
    }, serviceParameter.timeout ) ;
  }
};
TangoClass.prototype.getScriptName = function()
{
  let argv1 = process.argv[1] ;
  if ( argv1 )
  {
    argv1 = argv1.replace ( /\\/g, "/" ) ;
  }
  else
  {
    argv1 = "Unknown" ;
  }
  if ( argv1.indexOf ( '/' >= 0 ) )
  {
    return argv1.substring ( argv1.lastIndexOf ( '/' ) + 1 ) ; 
  }
  return argv1 ; 
}

let Tango = null ;

if ( typeof org === 'undefined' ) org = {} ;
if ( typeof org.gessinger === 'undefined' ) org.gessinger = {} ;
if ( typeof org.gessinger.tangojs === 'undefined' ) org.gessinger.tangojs = {} ;

if ( ! org.gessinger.tangojs.Tango )
{
  org.gessinger.tangojs.Tango = new TangoClass() ;
}
if ( ! Date.toRFC3339String )
{
  Date.prototype.toRFC3339String = function ()
  {
    return org.gessinger.tangojs.Tango.toRFC3339String ( this ) ;
  };
}
module.exports = org.gessinger.tangojs.Tango ;
