const MONTH_NAMES = {
  en: [
    'January',   'February', 'March',    'April'
  , 'May',       'June',     'July',     'August'
  , 'September', 'October',  'November', 'December'
  , 'Jan',       'Feb',      'Mar',      'Apr'
  , 'May',       'Jun',      'Jul',      'Aug'
  , 'Sep',       'Oct',      'Nov',      'Dec'
  ],
  de: [
    'Januar',    'Februar',  'März',     'April'
  , 'Mai',       'Juni',     'Juli',     'August'
  , 'September', 'Oktober',  'November', 'Dezember'
  , 'Jan',       'Feb',      'Mrz',      'Apr'
  , 'Mai',       'Jun',      'Jul',      'Aug'
  , 'Sep',       'Okt',      'Nov',      'Dez'
  ]
} ;

const DAY_NAMES = {
  en: [
    'Sunday' ,'Monday' ,'Tuesday' ,'Wednesday' ,'Thursday' ,'Friday' ,'Saturday'
  , 'Sun' ,'Mon' ,'Tue' ,'Wed' ,'Thu' ,'Fri' ,'Sat'
  ],
  de: [
    'Sonntag' ,'Montag' ,'Dienstag' ,'Mittwoch' ,'Donnerstag' ,'Freitag' ,'Samstag'
  , 'So' ,'Mo' ,'Di' ,'Mi' ,'Do' ,'Fr' ,'Sa'
  ]
} ;

const tangoDate = {
  _LZ: function (x) { return ( x < 0 || x > 9 ? "" : "0" ) + x ; },
  _LZ2: function (x)
  {
    if ( x < 0 || x >= 100 ) return "" + x ;
    if ( x >= 10 && x < 100 ) return "0" + x ;
    return "00" + x ;
  },
  formatDate: function ( date, format )
  {
    if ( typeof format === 'string' && format.indexOf ( "'" ) >= 0 )
    {
      const aa = format.split ( "'" ) ;
      let tt = "" ;
      for ( let ii = 0 ; ii < aa.length ; ii++ )
      {
        if ( ! aa[ii] )
        {
          continue ;
        }
        if ( ii & 0x01 )
        {
          tt += aa[ii] ;
        }
        else
        {
          tt += this.formatDate ( date, aa[ii] ) ;
        }
      }
      return tt ;
    }
    const language = "en" ;
    const mn = MONTH_NAMES[language] ;
    const dn = DAY_NAMES[language] ;

    if ( ! format ) format = "yyyy-MM-ddTHH:mm:ss.SSS" ;

    format=format+"";
    let result="";
    let i_format=0;
    let c="";
    let token="";
    let y=date.getFullYear()+"";
    const M=date.getMonth()+1;
    const d=date.getDate();
    const E=date.getDay();
    const H=date.getHours();
    const m=date.getMinutes();
    const s=date.getSeconds();
    const milliRest = date.getTime() % 1000 ;
    let yyyy,yy,MMMM,MMM,MM,dd,hh,h,mm,ss,ampm,HH,KK,K,kk,k;
    const value={};
    if ( y.length < 4 )
    {
      y=""+(y-0+1900);
    }
    value["y"]=""+y;
    value["yyyy"]=y;
    value["yy"]=y.substring(2,4);
    value["M"]=M;
    value["MM"]=this._LZ(M);
    value["MMM"]=mn[M+11];
    value["MMMM"]=mn[M-1];
    value["d"]=d;
    value["dd"]=this._LZ(d);
    value["E"]=dn[E+7];
    value["EE"]=dn[E];
    value["H"]=H;
    value["HH"]=this._LZ(H);
    if ( H === 0 )
    {
      value["h"]=12;
    }
    else
    if ( H>12 )
    {
      value["h"]=H-12;
    }
    else
    {
      value["h"]=H;
    }
    value["hh"]=this._LZ(value["h"]);
    if ( H>11 )
    {
      value["K"]=H-12;
    }
    else
    {
      value["K"]=H;
    }
    value["k"]=H+1;
    value["KK"]=this._LZ(value["K"]);
    value["kk"]=this._LZ(value["k"]);
    if ( H > 11)
    {
      value["a"]="PM";
    }
    else
    {
      value["a"]="AM";
    }
    value["m"]=m;
    value["mm"]=this._LZ(m);
    value["s"]=s;
    value["ss"]=this._LZ(s);
    value["SSS"]=this._LZ2(milliRest);
    while ( i_format < format.length )
    {
      c = format.charAt ( i_format ) ;
      token="";
      while (  ( format.charAt ( i_format ) === c )
            && ( i_format < format.length )
            )
      {
        token += format.charAt ( i_format++ ) ;
      }
      if ( value[token] != null )
      {
        result += value[token];
      }
      else
      {
        result += token;
      }
    }
    return result;
  },
  toRFC3339String: function ( date )
  {
    if ( !date )
    {
      date = new Date() ;
    }
    let to = date.getTimezoneOffset() ;
    const signum = to > 0 ? "-" : "+" ;
    if ( to < 0 ) to *= -1 ;
    const t = this.formatDate ( date )
          + signum
          + this._LZ ( Math.round ( to / 60 ) )
          + ":"
          + this._LZ ( to % 60 )
          ;
    return t ;
  }
} ;

module.exports = tangoDate ;
