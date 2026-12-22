import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polygon, Text as SvgText } from 'react-native-svg';

export function Radar({ rows }: { rows: { architecture: string; verifiedCoverage: number | null; assessedCoverage: number | null; assessedCount: number; totalCount: number }[] }) {
  const size = 230; const center = size / 2; const radius = 78;
  const point = (index: number, scale: number) => {
    const angle = -Math.PI / 2 + index * (Math.PI * 2 / rows.length);
    return `${center + Math.cos(angle) * radius * scale},${center + Math.sin(angle) * radius * scale}`;
  };
  const polygon = rows.map((row, index) => point(index, (row.verifiedCoverage || 0) / 100)).join(' ');
  return <View accessibilityLabel="Evidence-based cognitive progression radar. Self-report and exposure do not raise verified coverage.">
    <View style={styles.chartWrap}><Svg width={size} height={size} accessible={false}>
      {[0.25, 0.5, 0.75, 1].map((scale) => <Polygon key={scale} points={rows.map((_, index) => point(index, scale)).join(' ')} fill="none" stroke="#334b6d" strokeWidth="1" />)}
      {rows.map((_, index) => <Line key={index} x1={center} y1={center} x2={point(index, 1).split(',')[0]} y2={point(index, 1).split(',')[1]} stroke="#334b6d" strokeWidth="1" />)}
      <Polygon points={polygon} fill="rgba(110,231,215,0.22)" stroke="#6ee7d7" strokeWidth="2" />
      <Circle cx={center} cy={center} r="3" fill="#6ee7d7" />
      {rows.map((row, index) => { const [x, y] = point(index, 1.18).split(','); return <SvgText key={row.architecture} x={x} y={y} fill="#b8c7df" fontSize="10" fontWeight="700" textAnchor="middle">{row.architecture.slice(0, 4).toUpperCase()}</SvgText>; })}
    </Svg></View>
    {rows.map((row) => <View key={row.architecture} style={styles.row}><View><Text style={styles.label}>{row.architecture}</Text><Text style={styles.detail}>{row.assessedCount}/{row.totalCount} concepts assessed</Text></View><Text style={styles.value}>{row.verifiedCoverage === null ? 'Unassessed' : `${row.verifiedCoverage}%`}</Text></View>)}
    <Text style={styles.note}>Verified coverage is a lower bound. Exposure and self-reported knowledge are tracked separately.</Text>
  </View>;
}
const styles = StyleSheet.create({ chartWrap:{alignItems:'center',marginBottom:4}, row:{flexDirection:'row',justifyContent:'space-between',paddingVertical:10,borderBottomWidth:1,borderColor:'#2b405e'}, label:{fontWeight:'700',textTransform:'capitalize',color:'#dce7ff'},detail:{fontSize:12,color:'#9aacc8',marginTop:2},value:{fontWeight:'800',color:'#6ee7d7',alignSelf:'center'},note:{fontSize:12,color:'#9aacc8',lineHeight:17,marginTop:12} });
