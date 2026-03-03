function drawBarChart_FutureScore(svgElement, containerWidth, containerHeight) {
    // Clear existing chart if any
    svgElement.selectAll("*").remove();
    
    // Define margins and dimensions
    const margin = { top: 50, right: 30, bottom: 50, left: 240 };
    const width = containerWidth - margin.left - margin.right;
    const height = containerHeight - margin.top - margin.bottom;
    
    // Create chart group
    const chartGroup = svgElement.append("g")
        .attr("transform", `translate(${margin.left}, ${margin.top})`);
    
    // Create tooltip
    const tooltip = d3.select("#tooltip")
        .style("opacity", 0);
    
    // Load and process data
    d3.text("data/d3_kununu_Salaries_bubble_chart.json", function(error, text) {
        if (error) {
            console.error("Error loading data:", error);
            chartGroup.append("text").text("Error loading data.").attr("x", 10).attr("y", 20).attr("fill", "red");
            return;
        }
        
        // Parse the NDJSON format (one JSON object per line)
        const rawData = text.split('\n')
            .filter(line => line.trim() && !line.trim().startsWith('//')) // Remove empty lines and comments
            .map(line => {
                try {
                    return JSON.parse(line);
                } catch(e) {
                    console.error("Error parsing line:", line);
                    return null;
                }
            })
            .filter(d => d !== null); // Remove any failed parses
            
        // Ensure all numeric values are properly typed
        rawData.forEach(d => {
            d.frequency = +d.frequency;
            d.avg_salary = +d.avg_salary;
            d.avg_lower_salary = +d.avg_lower_salary;
            d.avg_upper_salary = +d.avg_upper_salary;
            d.salary_score = +d.salary_score;
            d.frequency_score = +d.frequency_score;
            d.future_score = +d.future_score;
        });
        
        // Sort data by future_score (descending)
        rawData.sort((a, b) => b.future_score - a.future_score);
        
        // Create scales
        const xScale = d3.scaleLinear()
            .domain([0, 1]) // future_score ranges from 0 to 1
            .range([0, width]);
            
        const yScale = d3.scaleBand()
            .domain(rawData.map(d => d.Industry))
            .range([0, height])
            .padding(0.2);
            
        // Color scale based on future_score
        const colorScale = d3.scaleLinear()
            .domain([0, 0.5, 1]) 
            .range(["#e0f3f8", "#74add1", "#08519c"]); // Light to dark blue
        
        // Draw axes
        // X-axis
        const xAxis = d3.axisBottom(xScale)
            .tickFormat(d => d3.format(".0%")(d)) // Format as percentage
            .ticks(5);
            
        chartGroup.append("g")
            .attr("class", "x-axis")
            .attr("transform", `translate(0, ${height})`)
            .call(xAxis);
            
        // X-axis label
        chartGroup.append("text")
            .attr("class", "axis-label")
            .attr("x", width / 2)
            .attr("y", height + 40)
            .attr("text-anchor", "middle")
            .text("Zukunfts-Score");
            
        // Y-axis
        const yAxis = d3.axisLeft(yScale);
        
        chartGroup.append("g")
            .attr("class", "y-axis")
            .call(yAxis);
        
        // Draw grid lines
        chartGroup.append("g")
            .attr("class", "grid")
            .selectAll("line.vertical")
            .data(xScale.ticks(5))
            .enter()
            .append("line")
            .attr("class", "vertical")
            .attr("x1", d => xScale(d))
            .attr("x2", d => xScale(d))
            .attr("y1", 0)
            .attr("y2", height)
            .attr("stroke", "#e0e0e0")
            .attr("stroke-width", 0.5);
        
        // Draw bars
        const bars = chartGroup.selectAll(".bar")
            .data(rawData)
            .enter()
            .append("rect")
            .attr("class", "bar")
            .attr("x", 0)
            .attr("y", d => yScale(d.Industry))
            .attr("width", 0) // Start with width 0 for animation
            .attr("height", yScale.bandwidth())
            .attr("fill", d => colorScale(d.future_score))
            .attr("stroke", "#333")
            .attr("stroke-width", 0.5)
            .on("mouseover", function(d) {
                // Highlight bar on hover
                d3.select(this)
                    .transition()
                    .duration(150)
                    .attr("opacity", 0.9)
                    .attr("stroke-width", 1.5);
                
                // Show tooltip
                tooltip.transition()
                    .duration(200)
                    .style("opacity", 0.9);
                
                tooltip.html(`
                    <strong>${d.Industry}</strong><br/>
                    Gehalt: ${d.avg_salary.toLocaleString('de-CH')} CHF<br/>
                    Spanne: ${d.avg_lower_salary.toLocaleString('de-CH')} - ${d.avg_upper_salary.toLocaleString('de-CH')} CHF<br/>
                    Häufigkeit: ${d.frequency} Jobs<br/>
                    Zukunfts-Score: ${(d.future_score * 100).toFixed(1)}%
                `)
                    .style("left", (d3.event.pageX + 10) + "px")
                    .style("top", (d3.event.pageY - 28) + "px");
            })
            .on("mouseout", function(d) {
                // Restore bar style on mouseout
                d3.select(this)
                    .transition()
                    .duration(150)
                    .attr("opacity", 1)
                    .attr("stroke-width", 0.5);
                
                // Hide tooltip
                tooltip.transition()
                    .duration(500)
                    .style("opacity", 0);
            });
        
        // Animate bars growing
        bars.transition()
            .duration(800)
            .delay((d, i) => i * 40)
            .attr("width", d => xScale(d.future_score));
        
        // Add value labels at the end of each bar
        const valueLabels = chartGroup.selectAll(".value-label")
            .data(rawData)
            .enter()
            .append("text")
            .attr("class", "value-label")
            .attr("x", d => xScale(d.future_score) + 5)  // Position just after the bar
            .attr("y", d => yScale(d.Industry) + yScale.bandwidth() / 2 + 4)  // Center vertically
            .attr("font-size", "10px")
            .attr("fill", "#333")
            .style("opacity", 0)  // Start invisible for animation
            .text(d => d3.format(".0%")(d.future_score));  // Format as percentage
        
        // Animate labels appearing
        valueLabels.transition()
            .duration(800)
            .delay((d, i) => i * 40 + 300)  // Delay slightly more than the bars
            .style("opacity", 1);
            
        // Add chart title
        chartGroup.append("text")
            .attr("class", "chart-title")
            .attr("x", width / 2)
            .attr("y", -20)
            .attr("text-anchor", "middle")
            .attr("font-size", "18px")
            .attr("font-weight", "bold")
            .text("Zukunftsorientierte Branchen (basierend auf Gehalt und Häufigkeit)");
            
        // Add legend
        const legendX = 20;
        const legendY = height + 70;
        
        // Legend container
        const legend = chartGroup.append("g")
            .attr("class", "legend")
            .attr("transform", `translate(${legendX}, ${legendY})`);
            
        // Legend title
        legend.append("text")
            .attr("x", 0)
            .attr("y", 0)
            .attr("font-size", "12px")
            .attr("font-weight", "bold")
            .text("Zukunfts-Score Berechnung:");
            
        // Legend explanation
        const explanationText = [
            "• 50% Gehalts-Score (normalisiert)",
            "• 50% Häufigkeits-Score (normalisiert)"
        ];
        
        explanationText.forEach((text, i) => {
            legend.append("text")
                .attr("x", 0)
                .attr("y", 20 + i * 18)
                .attr("font-size", "11px")
                .text(text);
        });
    });
}
