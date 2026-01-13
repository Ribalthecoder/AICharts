import { LineChart, PieChart, BarChart, StackedBarChart } from 'react-native-chart-kit';
import { Text, View, StyleSheet, Dimensions } from 'react-native';

const screenWidth = Dimensions.get('window').width;



export const PieChartComponent = ({ data }) => {
    // Comprehensive safety checks
    if (!data || (!Array.isArray(data) && typeof data !== 'object') || (Array.isArray(data) && data.length === 0)) {
      console.log('❌ Invalid pie chart data:', data);
      return (
        <View style={styles.chartPreview}>
          <Text style={styles.mockChartText}>Invalid pie chart data</Text>
        </View>
      );
    }

    try {
      // Handle both array format and single object format
      let chartData = [];

      if (Array.isArray(data)) {
        chartData = data.map((item, index) => ({
          name: item.title || item.name || item.label || `Item ${index + 1}`,
          population: parseFloat(item.value || item.population || item.count || 0),
          color: item.color || `hsl(${index * 60}, 70%, 50%)`,
          legendFontColor: item.legendFontColor || '#333',
          legendFontSize: item.legendFontSize || 14,
        }));
      } else {
        // Handle single object case
        chartData = [{
          name: data.title || data.name || data.label || 'Data',
          population: parseFloat(data.value || data.population || data.count || 0),
          color: data.color || '#8645f4',
          legendFontColor: data.legendFontColor || '#333',
          legendFontSize: data.legendFontSize || 14,
        }];
      }

      // Validate that we have valid data
      if (chartData.length === 0 || chartData.every(item => item.population === 0)) {
        console.log('❌ No valid numeric data found');
        return (
          <View style={styles.chartPreview}>
            <Text style={styles.mockChartText}>No valid data to display</Text>
          </View>
        );
      }



      return (
        <View style={{
          backgroundColor: '#f8f9fa',
          padding: 16,
          borderRadius: 12,
          marginVertical: 8,
          alignItems: 'center'
        }}>
          <Text style={{
            fontSize: 18,
            fontWeight: 'bold',
            marginBottom: 16,
            color: '#333'
          }}>
            Data Visualization
          </Text>

          <PieChart
            data={chartData}
            width={screenWidth * 0.8}
            height={220}
            chartConfig={{
              color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
            }}
            accessor="population"
            backgroundColor="transparent"
            paddingLeft="15"
            absolute
          />
        </View>
      );
    } catch (error) {
      console.error('❌ Error rendering pie chart:', error);
      return (
        <View style={styles.chartPreview}>
          <Text style={styles.mockChartText}>Error rendering pie chart: {error.message}</Text>
        </View>
      );
    }
  };

 
 export const BarChartComponent = ({ data }) => {

    if (!data || typeof data !== 'object' || !data.labels || !data.datasets || !Array.isArray(data.datasets)) {
      console.log('❌ Invalid bar chart data structure:', data);
      return (
        <View style={styles.chartPreview}>
          <Text style={styles.mockChartText}>Invalid bar chart data structure</Text>
        </View>
      );
    }

    try {
      // Validate datasets
      const validDatasets = data.datasets.filter(dataset =>
        dataset && Array.isArray(dataset.data) && dataset.data.length > 0
      );

      if (validDatasets.length === 0) {
        console.log('❌ No valid datasets found');
        return (
          <View style={styles.chartPreview}>
            <Text style={styles.mockChartText}>No valid datasets found</Text>
          </View>
        );
      }

      // Ensure numeric data
      const processedData = {
        ...data,
        datasets: validDatasets.map(dataset => ({
          ...dataset,
          data: dataset.data.map(value => parseFloat(value) || 0)
        }))
      };



      const chartConfig = {
        backgroundColor: "#ffffff",
        backgroundGradientFrom: "#ffffff",
        backgroundGradientTo: "#ffffff",
        decimalPlaces: 0,
        color: (opacity = 1) => `rgba(134, 65, 244, ${opacity})`,
        labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
        style: {
          borderRadius: 16
        }
      };

      return (
        <View style={{
          backgroundColor: '#f8f9fa',
          padding: 16,
          borderRadius: 12,
          marginVertical: 8,
          alignItems: 'center'
        }}>
          <Text style={{
            fontSize: 18,
            fontWeight: 'bold',
            marginBottom: 16,
            color: '#333'
          }}>
            Bar Chart Analysis
          </Text>

          <BarChart
            data={processedData}
            width={screenWidth * 0.9}
            height={220}
            chartConfig={chartConfig}
            style={{
              marginVertical: 8,
              borderRadius: 16
            }}
            yAxisLabel=""
            yAxisSuffix=""
            showValuesOnTopOfBars={true}
          />
        </View>
      );
    } catch (error) {
      console.error('❌ Error rendering bar chart:', error);
      return (
        <View style={styles.chartPreview}>
          <Text style={styles.mockChartText}>Error rendering bar chart: {error.message}</Text>
        </View>
      );
    }
  };


 export const LineChartComponent = ({ data }) => {

    if (!data || typeof data !== 'object' || !data.labels || !data.datasets || !Array.isArray(data.datasets)) {
      console.log('❌ Invalid line chart data structure:', data);
      return (
        <View style={styles.chartPreview}>
          <Text style={styles.mockChartText}>Invalid line chart data structure</Text>
        </View>
      );
    }

    try {
      // Validate and process datasets
      const validDatasets = data.datasets.filter(dataset =>
        dataset && Array.isArray(dataset.data) && dataset.data.length > 0
      );

      if (validDatasets.length === 0) {
        console.log('❌ No valid datasets found');
        return (
          <View style={styles.chartPreview}>
            <Text style={styles.mockChartText}>No valid datasets found</Text>
          </View>
        );
      }

      const dataWithColor = {
        ...data,
        datasets: validDatasets.map(dataset => ({
          ...dataset,
          data: dataset.data.map(value => parseFloat(value) || 0),
          color: (opacity = 1) => `rgba(134, 65, 244, ${opacity})`
        }))
      };



      const chartConfig = {
        backgroundColor: "#ffffff",
        backgroundGradientFrom: "#ffffff",
        backgroundGradientTo: "#ffffff",
        decimalPlaces: 0,
        color: (opacity = 1) => `rgba(134, 65, 244, ${opacity})`,
        labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
        style: {
          borderRadius: 16
        },
        propsForDots: {
          r: "4",
          strokeWidth: "2",
          stroke: "#8645f4"
        }
      };

      return (
        <View style={{
          backgroundColor: '#f8f9fa',
          padding: 16,
          borderRadius: 12,
          marginVertical: 8,
          alignItems: 'center'
        }}>
          <Text style={{
            fontSize: 18,
            fontWeight: 'bold',
            marginBottom: 16,
            color: '#333'
          }}>
            Trend Analysis
          </Text>

          <LineChart
            data={dataWithColor}
            width={screenWidth * 0.9}
            height={220}
            chartConfig={chartConfig}
            bezier
            style={{
              marginVertical: 8,
              borderRadius: 16
            }}
          />
        </View>
      );
    } catch (error) {
      console.error('❌ Error rendering line chart:', error);
      return (
        <View style={styles.chartPreview}>
          <Text style={styles.mockChartText}>Error rendering line chart: {error.message}</Text>
        </View>
      );
    }
  };

  
  export const StackedBarChartComponent = ({ data }) => {

    // Basic validation without excessive logging
    if (!data || typeof data !== 'object') {
      return (
        <View style={styles.chartPreview}>
          <Text style={styles.mockChartText}>Invalid stacked bar chart data</Text>
        </View>
      );
    }

    // Check for required properties
    if (!data.labels || !data.legend || !data.data || !data.barColors) {
      return (
        <View style={styles.chartPreview}>
          <Text style={styles.mockChartText}>Missing required chart properties</Text>
        </View>
      );
    }

    try {
      // Validate data structure
      if (!Array.isArray(data.labels) || !Array.isArray(data.legend) ||
        !Array.isArray(data.data) || !Array.isArray(data.barColors)) {
        throw new Error('Invalid array properties');
      }

      // Process and clean the data
      const processedData = {
        labels: data.labels,
        legend: data.legend,
        data: data.data.map(dataPoint => {
          if (Array.isArray(dataPoint)) {
            return dataPoint.map(value => parseFloat(value) || 0);
          }
          return [parseFloat(dataPoint) || 0];
        }),
        barColors: data.barColors
      };

      const chartConfig = {
        backgroundColor: "#ffffff",
        backgroundGradientFrom: "#ffffff",
        backgroundGradientTo: "#ffffff",
        decimalPlaces: 0,
        color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
        labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
        style: {
          borderRadius: 16
        }
      };



      return (
        <View style={{
          backgroundColor: '#f8f9fa',
          padding: 16,
          borderRadius: 12,
          marginVertical: 8,
          alignItems: 'center'
        }}>
          <Text style={{
            fontSize: 18,
            fontWeight: 'bold',
            marginBottom: 16,
            color: '#333'
          }}>
            Stacked Bar Analysis
          </Text>

          <StackedBarChart
            data={processedData}
            width={screenWidth * 0.85}
            height={220}
            chartConfig={chartConfig}
            hideLegend={false}
            style={{
              marginVertical: 8,
              borderRadius: 16
            }}
          />
        </View>
      );
    } catch (error) {
      console.error('❌ Stacked bar chart error:', error.message);

      return (
        <View style={styles.chartPreview}>
          <Text style={styles.mockChartText}>
            Error rendering stacked bar chart: {error.message}
          </Text>
        </View>
      );
    }
  };
   const extractChartDataFromResponse = (response, userMessage = '') => {
      const startMarker = '**CHART_DATA_START**';
      const endMarker = '**CHART_DATA_END**';
  
      const startIndex = response.indexOf(startMarker);
      const endIndex = response.indexOf(endMarker);
  
      if (startIndex === -1 || endIndex === -1) {
        return null;
      }
  
      try {
        let jsonString = response.substring(
          startIndex + startMarker.length,
          endIndex
        ).trim();
  
        // Clean up common issues with AI-generated JSON
        jsonString = jsonString
          .replace(/```json/g, '')  // Remove code block markers
          .replace(/```/g, '')      // Remove remaining code block markers
          .replace(/^\s*[\r\n]+/gm, '') // Remove empty lines
          .trim();
  
        // Additional cleanup for malformed JSON
        if (jsonString.startsWith('`') && jsonString.endsWith('`')) {
          jsonString = jsonString.slice(1, -1).trim();
        }
  
        // Validate that we have actual content
        if (!jsonString || jsonString.length < 3) {
          return null;
        }
  
        // Try to parse the JSON
        const parsedData = JSON.parse(jsonString);
  
        // 🔥 IMPROVED CHART TYPE DETECTION
        let chartType = null;
  
        if (Array.isArray(parsedData)) {
          // Check if it's pie chart data
          if (parsedData[0]?.name && (parsedData[0]?.population !== undefined || parsedData[0]?.value !== undefined)) {
            chartType = 'pie';
          }
        } else if (parsedData && typeof parsedData === 'object') {
  
          // 1. Check for stacked bar chart FIRST (most specific)
          if (parsedData.labels &&
            parsedData.legend &&
            parsedData.data &&
            Array.isArray(parsedData.data) &&
            parsedData.barColors) {
  
            const hasValidDataStructure = parsedData.data.every(item => Array.isArray(item));
  
            if (hasValidDataStructure) {
              chartType = 'stacked';
            }
          }
          // 2. Check for bar/line chart (has labels and datasets)
          else if (parsedData.labels && parsedData.datasets && Array.isArray(parsedData.datasets)) {
  
            // 🔥 NEW: Determine if it's bar or line based on user request
            const messageToCheck = userMessage.toLowerCase();
  
            // Check for explicit line chart indicators
            const lineIndicators = [
              'line chart', 'line graph', 'trend chart', 'trend graph',
              'trend analysis', 'show trend', 'trend line', 'line visualization',
              'time series', 'progression chart', 'growth chart'
            ];
  
            // Check for explicit bar chart indicators  
            const barIndicators = [
              'bar chart', 'bar graph', 'column chart', 'histogram',
              'bar visualization', 'vertical bars', 'horizontal bars'
            ];
  
            const isLineRequested = lineIndicators.some(indicator =>
              messageToCheck.includes(indicator)
            );
  
            const isBarRequested = barIndicators.some(indicator =>
              messageToCheck.includes(indicator)
            );
  
            // Prioritize explicit requests
            if (isLineRequested && !isBarRequested) {
              chartType = 'line';
            } else if (isBarRequested && !isLineRequested) {
              chartType = 'bar';
            } else {
              // 🔥 FALLBACK: Analyze the response content for context clues
              const responseToCheck = response.toLowerCase();
  
              // Look for line chart context in the AI response
              const responseLineIndicators = [
                'trend', 'over time', 'progression', 'growth', 'decline',
                'timeline', 'temporal', 'sequence', 'continuous', 'flowing',
                'line chart', 'trend analysis'
              ];
  
              const responseBarIndicators = [
                'comparison', 'compare', 'category', 'categories',
                'different', 'various', 'bar chart', 'column'
              ];
  
              const responseHasLineContext = responseLineIndicators.some(indicator =>
                responseToCheck.includes(indicator)
              );
  
              const responseHasBarContext = responseBarIndicators.some(indicator =>
                responseToCheck.includes(indicator)
              );
  
              if (responseHasLineContext && !responseHasBarContext) {
                chartType = 'line';
              } else {
                // Default to bar if no clear indicators
                chartType = 'bar';
              }
            }
          }
        }
  
        if (!chartType) {
          return null;
        }
  
        // Only log successful chart detection
        console.log(`🎯 Chart detected: ${chartType} (based on: "${userMessage}")`);
  
        return {
          type: chartType,
          data: parsedData
        };
  
      } catch (error) {
        // Only log actual parsing errors, not every call
        if (error.message.includes('JSON')) {
          console.error('❌ Chart data parsing error:', error.message);
        }
        return null;
      }
    };
  const styles = StyleSheet.create({
  chartPreview: {
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 12,
    marginVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 120,
  },
  mockChartText: {
    fontSize: 16,
    color: '#888',
    textAlign: 'center',
  },
});

export { LineChart, BarChart, PieChart, extractChartDataFromResponse };
