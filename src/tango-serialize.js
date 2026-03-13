const tangoSerialize = {
  splitJSONObjects: function ( str, max, flag )
  {
    const list = [] ;
    let pcounter = 1 ;
    let q = "" ;
    let i0 = 0 ;
    let i = 1 ;
    const firstIsBraces = str.charAt ( 0 ) === '{' ;
    for ( i = 1 ; i < str.length ; i++ )
    {
      if ( max && i - i0 > max )
      {
        return { invalid: true, size: true, max: max, actual: i - i0 } ;
      }
      let c = str.charAt ( i ) ;
      if ( c === '"' || c === "'" )
      {
        q = c ;
        for ( let j = i+1 ; j < str.length ; j++ )
        {
          if ( max && j - i0 > max )
          {
            return { invalid: true, size: true, max: max, actual: j - i0 } ;
          }
          c = str.charAt ( j ) ;
          if ( c === q )
          {
            if ( str.charAt  ( j - 1 ) === '\\' )
            {
              continue ;
            }
            i = j ;
            break ;
          }
        }
      }
      if ( c === '{' )
      {
        pcounter++ ;
        continue ;
      }
      if ( c === '}' )
      {
        pcounter-- ;
        if ( pcounter === 0 )
        {
          list.push ( str.substring ( i0, i + 1 ) ) ;
          i0 = i + 1 ;
          for ( ; i0 < str.length ; i0++ )
          {
            if ( str.charAt ( i0 ) === '{' )
            {
              i = i0 - 1 ;
              break ;
            }
          }
        }
        continue ;
      }
    }
    if ( i0 < str.length )
    {
      list.push ( str.substring ( i0 ) ) ;
    }
    if ( flag && pcounter )
    {
      console.log ( "pcounter!==0|" + list[list.length-1] ) ;
      console.log ( "list.length=" + list.length ) ;
    }
    return { list: list, lastLineIsPartial: pcounter !== 0, firstIsBraces: firstIsBraces, pcounter: pcounter } ;
  },
  serialize: function ( obj )
  {
    const old = Date.prototype.toJSON ;
    try
    {
      Date.prototype.toJSON = function()
      {
        return { type:'Date', 'value': this.toISOString() } ;
      };
      return JSON.stringify ( obj ) ;
    }
    finally
    {
      Date.prototype.toJSON = old ;
    }
  },
  deepDeserializeClass: function ( obj )
  {
    if ( ! obj ) return ;
    for ( const k in obj )
    {
      if ( ! obj.hasOwnProperty ( k ) ) continue ;

      const o = obj[k] ;
      if ( ! o ) continue ;

      if ( typeof o.type === 'string' )
      {
        if ( o.type === 'Date' )
        {
          obj[k] = new Date ( o.value ) ;
          continue ;
        }
        if ( o.type === "Buffer" && this.isArray ( o.data ) )
        {
          obj[k] = Buffer.from ( o.data ) ;
          continue ;
        }
      }
      if ( o.className && typeof o.className === 'string' )
      {
// console.log ( "o.className=" + o.className ) ;
      }
      if ( typeof o === 'object' )
      {
        this.deepDeserializeClass ( o ) ;
      }
    }
  },
  deserialize: function ( serializedObject, classNameToConstructor, deepClassInspection )
  {
    let that ;
    let obj = serializedObject ;
    if ( deepClassInspection !== false ) deepClassInspection = true ;
    if ( typeof serializedObject === 'string' )
    {
      obj = JSON.parse ( serializedObject ) ;
    }
    if ( deepClassInspection ) this.deepDeserializeClass ( obj ) ;
    if ( obj.className && typeof obj.className === 'string' )
    {
      let f ;
      if ( classNameToConstructor )
      {
        const mcn = classNameToConstructor[obj.className] ;
        if ( mcn )
        {
          that = f = new mcn() ;
        }
      }
      if ( ! f )
      {
        throw new Error ( 'Cannot deserialize class "' + obj.className + '": not found in classNameToConstructor map.' ) ;
      }
      for ( const k in obj )
      {
        if ( ! obj.hasOwnProperty ( k ) ) continue ;
        const o = obj[k] ;
        if ( o && typeof o === 'object' )
        {
          if ( o.className && typeof o.className === 'string' )
          {
            that[k] = this.deserialize ( o ) ;
            continue ;
          }
        }
        that[k] = obj[k]  ;
      }
    }
    return that ;
  }
} ;

module.exports = tangoSerialize ;
