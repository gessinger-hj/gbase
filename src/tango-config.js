const tangoConfig = {
  setProperty: function ( name, value )
  {
    if ( ! this._envMap ) this._envMap = {} ;
    this._envMap[name] = value ;
  },
  getProperty: function ( name, defaultValue )
  {
    let value ;
    if ( this._envMap )
    {
      value = this._envMap[name] ;
      if ( typeof value !== 'undefined' )
      {
        if ( typeof value === 'object' ) return defaultValue ? defaultValue : "true" ;
        return value ;
      }
    }
    if ( ! this._envMap )
    {
      this._envMap = {} ;
    }
    let i ;
    if ( ! this.argsDone )
    {
      this.argsDone = true ;
      for ( i = 2 ; i < process.argv.length ; i++ )
      {
        const p = process.argv[i] ;
        if ( p.indexOf ( "-D" ) === 0 )
        {
          if (  p.length < 3
             || p.charAt ( 2 ) === '='
             )
          {
            console.log ( "Missing option name: " + p ) ;
            return ;
          }
          const pos = p.indexOf ( '=' ) ;
          if ( pos < 0 )
          {
            this.setProperty ( p.substring ( 2 ), {} ) ;
          }
          else
          {
            this.setProperty ( p.substring ( 2, pos )
                             , p.substring ( pos + 1 )
                              ) ;
          }
          continue ;
        }
        if ( p.indexOf ( "--" ) === 0 )
        {
          if (  p.length < 3
             || p.charAt ( 2 ) === '='
             )
          {
            console.log ( "Missing option name: " + p ) ;
            return ;
          }
          const pos = p.indexOf ( '=' ) ;
          if ( pos < 0 )
          {
            this.setProperty ( p.substring ( 2 ), {} ) ;
          }
          else
          {
            this.setProperty ( p.substring ( 2, pos )
                             , p.substring ( pos + 1 )
                              ) ;
          }
        }
      }
    }
    value = this._envMap[name] ;
    if ( typeof value !== 'undefined' )
    {
      if ( typeof value === 'object' ) return defaultValue ? defaultValue : "true" ;
      return value ;
    }
    value = process.env[name] ;
    if ( ! value && typeof value !== 'string' && name.indexOf ( '.' ) > 0 )
    {
      name = name.replace ( /\./g, '_' ) ;
      value = process.env[name] ;
      if ( ! value && typeof value !== 'string' )
      {
        name = name.toUpperCase() ;
        value = process.env[name] ;
      }
    }
    if ( typeof value !== 'undefined' )
    {
      this._envMap[name] = value ;
      return value ;
    }

    return defaultValue ;
  },
  getBool: function ( name, defaultValue )
  {
    const v = this.getProperty ( name ) ;
    if ( ! v ) return defaultValue ;
    if ( v === "true" || v === "1" || v === "yes" || v === "y" ) return true ;
    return false ;
  },
  getInt: function ( name, defaultValue )
  {
    const v = this.getProperty ( name ) ;
    if ( ! v ) return defaultValue ;
    const n = parseInt ( v ) ;
    if ( isNaN ( n ) ) return defaultValue ;
    return n ;
  }
} ;

module.exports = tangoConfig ;
